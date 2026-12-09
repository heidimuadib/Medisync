import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { GlobalLayout } from '../../layout/GlobalLayout';
import {
  Container, Box, Typography, Button, Stack, Grid,
  Dialog, DialogContent, TextField, Alert, CircularProgress, Link, IconButton, InputAdornment
} from '@mui/material';
import { Calendar, Shield, Smartphone, MessageCircle, Eye, EyeOff, X, CheckCircle2, Zap, ArrowRight } from 'lucide-react';
import api from '../../api';
import { QueueTicket } from './QueueTicket';

// ─── Light input style (white surface, navy text, blue focus) ─────
const lightInput = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#ffffff',
    borderRadius: '6px',
    '& fieldset': { borderColor: '#e2e8f0' },
    '&:hover fieldset': { borderColor: '#94a3b8' },
    '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
  },
  '& .MuiInputLabel-root': {
    color: '#475569',
    '&.Mui-focused': { color: '#3b82f6' },
  },
  '& .MuiInputBase-input': {
    color: '#0f172a',
    padding: '16px',
  },
};

// ─── Error wording ────────────────────────────────────────────────
// Errors name the cause and the next step; a generic fallback is never shown.
const serverMessage = (err: unknown): string | undefined => {
  if (typeof err !== 'object' || err === null) return undefined;
  const data = (err as { response?: { data?: { message?: unknown } } }).response?.data;
  return typeof data?.message === 'string' ? data.message : undefined;
};

const serverStatus = (err: unknown): number | undefined => {
  if (typeof err !== 'object' || err === null) return undefined;
  const status = (err as { response?: { status?: unknown } }).response?.status;
  return typeof status === 'number' ? status : undefined;
};

// ─── Auth Modal ────────────────────────────────────────────────
type SignupStep = 'email' | 'verification' | 'password';

const STEP_LABELS: Record<SignupStep, string> = {
  email: 'Step 1 of 3 — Email',
  verification: 'Step 2 of 3 — Verification code',
  password: 'Step 3 of 3 — Password',
};

const AuthModal: React.FC<{
  open: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}> = ({ open, onClose, initialMode = 'login' }) => {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [signupStep, setSignupStep] = useState<SignupStep>('email');
  const [formData, setFormData] = useState({ email: '', password: '', confirmPassword: '', code: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setIsLogin(initialMode === 'login');
    setSignupStep('email');
  }, [initialMode, open]);

  useEffect(() => {
    if (open) {
      setError(null);
      setFormData({ email: '', password: '', confirmPassword: '', code: '' });
    }
  }, [open]);

  const authErrorMessage = (err: unknown): string => {
    if (serverStatus(err) === 401) {
      return 'Incorrect email or password. Check both and try again.';
    }
    const message = serverMessage(err);
    if (message) return message;
    if (isLogin) return "We couldn't sign you in. Check your connection and try again.";
    if (signupStep === 'verification') {
      return "We couldn't verify that code. Check the code and try again.";
    }
    return "We couldn't continue. Check your connection and try again.";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && signupStep === 'password' && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Enter the same password in both fields.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isLogin) {
        const response = await api.post('/auth/login', { email: formData.email, password: formData.password });
        const { token, user } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        onClose();
        if (user.role === 'STAFF') navigate('/staff/dashboard');
        else if (user.role === 'DOCTOR') navigate('/doctor/dashboard');
        else {
          if (user.profile_completed === false) {
            navigate('/profile-completion');
          } else {
            navigate('/patient/dashboard');
          }
        }
      } else {
        // Multi-step signup logic
        if (signupStep === 'email') {
          await api.post('/auth/initiate-signup', { email: formData.email });
          setSignupStep('verification');
        } else if (signupStep === 'verification') {
          await api.post('/auth/verify-email', { token: formData.code });
          setSignupStep('password');
        } else if (signupStep === 'password') {
          await api.post('/auth/complete-signup', { token: formData.code, password: formData.password });
          // Auto login after successful signup
          const loginRes = await api.post('/auth/login', { email: formData.email, password: formData.password });
          const { token, user } = loginRes.data;
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));
          onClose();

          if (user.profile_completed === false) {
            navigate('/profile-completion');
          } else {
            navigate('/patient/dashboard');
          }
        }
      }
    } catch (err: unknown) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.post('/auth/google', {
          accessToken: tokenResponse.access_token
        });

        const { user, token } = response.data;

        // Save auth data
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));

        // Redirect based on role
        if (user.role === 'ADMIN') navigate('/admin');
        else if (user.role === 'DOCTOR') navigate('/doctor');
        else if (user.role === 'STAFF') navigate('/staff');
        else {
          if (user.profile_completed === false) {
            navigate('/profile-completion');
          } else {
            navigate('/patient/dashboard');
          }
        }

        onClose();
      } catch (err: unknown) {
        console.error('Google Auth Error:', err);
        setError(serverMessage(err) || 'Google authentication failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    onError: () => {
      setError('Google Login was unsuccessful. Please try again.');
    },
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 6,
            boxShadow: 'none',
          }
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 3, sm: 5 }, position: 'relative' }}>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            position: 'absolute', top: 16, right: 16,
            color: '#475569',
            '&:hover': { color: '#0f172a', bgcolor: '#f8fafc' }
          }}
        >
          <X size={20} />
        </IconButton>

        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box
            component="img"
            src="/gsypharma_logo.png"
            alt="GSY Pharma Logo"
            sx={{ width: 48, height: 48, borderRadius: 1, mb: 2 }}
          />
          {!isLogin && (
            <Typography sx={{ color: '#3b82f6', fontWeight: 700, fontSize: '0.9rem', mb: 1 }}>
              {STEP_LABELS[signupStep]}
            </Typography>
          )}
          <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 700, mb: 1, letterSpacing: '-0.02em' }}>
            {isLogin ? 'Sign in to GSY Pharma' : signupStep === 'email' ? 'Create Account' : signupStep === 'verification' ? 'Verify Email' : 'Secure Account'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569', maxWidth: '280px', mx: 'auto' }}>
            {isLogin ? 'Enter your email and password to open your patient portal' : signupStep === 'email' ? 'Enter your email to create your account' : signupStep === 'verification' ? `We sent a code to ${formData.email}` : 'Choose a strong password for your new account'}
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, position: 'relative', zIndex: 1 }}>
          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 1 }}>{error}</Alert>}

          {isLogin ? (
            <>
              <TextField
                label="Email Address" name="email" type="email" autoComplete="email" value={formData.email}
                onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setError(null); }}
                fullWidth required variant="outlined" sx={lightInput}
              />
              <TextField
                label="Password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={formData.password}
                onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setError(null); }}
                fullWidth required variant="outlined" sx={lightInput}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          onMouseDown={(e) => e.preventDefault()}
                          edge="end"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          sx={{ color: '#475569', mr: 0.5 }}
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }
                }}
              />
            </>
          ) : (
            <>
              {signupStep === 'email' && (
                <TextField
                  label="Email Address" name="email" type="email" autoComplete="email" value={formData.email}
                  onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setError(null); }}
                  fullWidth required variant="outlined" sx={lightInput}
                />
              )}
              {signupStep === 'verification' && (
                <TextField
                  label="Verification Code" name="code" value={formData.code} autoComplete="one-time-code" inputMode="numeric"
                  onChange={(e) => { setFormData({ ...formData, code: e.target.value }); setError(null); }}
                  fullWidth required variant="outlined" placeholder="000 000" sx={lightInput}
                  slotProps={{
                    htmlInput: { style: { textAlign: 'center', letterSpacing: '8px', fontSize: '1.2rem', fontWeight: 800 } }
                  }}
                />
              )}
              {signupStep === 'password' && (
                <>
                  <TextField
                    label="New Password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={formData.password}
                    onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setError(null); }}
                    fullWidth required variant="outlined" sx={lightInput}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              onMouseDown={(e) => e.preventDefault()}
                              edge="end"
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              sx={{ color: '#475569', mr: 0.5 }}
                            >
                              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />
                  <TextField
                    label="Confirm Password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={formData.confirmPassword}
                    onChange={(e) => { setFormData({ ...formData, confirmPassword: e.target.value }); setError(null); }}
                    fullWidth required variant="outlined" sx={lightInput}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              onMouseDown={(e) => e.preventDefault()}
                              edge="end"
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              sx={{ color: '#475569', mr: 0.5 }}
                            >
                              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />
                </>
              )}
            </>
          )}

          <Button
            type="submit" variant="contained" fullWidth size="large" disabled={loading}
            sx={{
              py: 1.5, mt: 1, borderRadius: 1, fontWeight: 700, fontSize: '1rem',
              bgcolor: '#3b82f6',
              textTransform: 'none',
              '&:hover': { bgcolor: '#2563eb' }
            }}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> :
              isLogin ? 'Sign In' :
                signupStep === 'email' ? 'Continue' :
                  signupStep === 'verification' ? 'Verify Code' : 'Create Account'}
          </Button>

          {!isLogin && signupStep !== 'email' && (
            <Button
              type="button"
              variant="text"
              size="small"
              onClick={() => setSignupStep(signupStep === 'password' ? 'verification' : 'email')}
              sx={{ color: 'text.secondary', textTransform: 'none' }}
            >
              ← Back
            </Button>
          )}

          {(isLogin || signupStep === 'email') && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', my: 1 }}>
                <Box sx={{ flex: 1, height: '1px', bgcolor: '#e2e8f0' }} />
                <Typography sx={{ mx: 2, color: 'text.secondary', fontSize: '0.85rem', fontWeight: 600 }}>OR</Typography>
                <Box sx={{ flex: 1, height: '1px', bgcolor: '#e2e8f0' }} />
              </Box>

              <Button
                type="button"
                variant="outlined"
                fullWidth
                size="large"
                onClick={() => handleGoogleAuth()}
                disabled={loading}
                sx={{
                  py: 1.5,
                  borderRadius: 1,
                  fontWeight: 600,
                  fontSize: '1rem',
                  color: '#0f172a',
                  borderColor: '#e2e8f0',
                  textTransform: 'none',
                  bgcolor: '#ffffff',
                  display: 'flex',
                  gap: 1.5,
                  '&:hover': { bgcolor: '#f8fafc', borderColor: '#cbd5e1' }
                }}
              >
                <svg width={20} height={20} viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.63 13.02 17.86 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.5 24.5c0-1.67-.15-3.27-.44-4.82H24v9.13h12.7c-.55 2.77-2.1 5.14-4.47 6.77l7.12 5.52C43.84 37.32 46.5 31.4 46.5 24.5z" />
                  <path fill="#FBBC05" d="M10.54 28.41c-.48-1.43-.74-2.95-.74-4.41 0-1.54.27-3.04.74-4.41l-7.98-6.19C.89 16 0 19.41 0 23c0 3.59.89 7 2.56 10.19l7.98-6.19z" />
                  <path fill="#34A853" d="M24 46c6.47 0 11.9-2.38 15.92-6.5l-7.12-5.52c-2.03 1.38-4.64 2.22-7.84 2.22-6.14 0-11.37-3.52-13.46-8.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                {isLogin ? 'Sign in with Google' : 'Continue with Google'}
              </Button>
            </>
          )}
        </Box>

        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {isLogin ? "New to GSY Pharma? " : "Already have an account? "}
            <Link
              component="button" type="button" variant="body2"
              onClick={() => { setIsLogin(!isLogin); setError(null); }}
              sx={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
            >
              {isLogin ? 'Create an account' : 'Sign in instead'}
            </Link>
          </Typography>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

// ─── Main Landing Page ─────────────────────────────────────────
const APK_URL = 'https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk';

const FEATURES = [
  { icon: Zap, title: 'Real-time Queue Status', desc: "No more wondering when it's your turn. Track your live queue position directly from your phone and arrive just in time for your consultation." },
  { icon: MessageCircle, title: 'Direct Clinic Chat', desc: 'Need to ask a quick question before your visit? Use the clinic chat to ask the clinic team directly.' },
  { icon: Calendar, title: 'Instant Appointments', desc: 'Book and manage your clinic visits. Choose the time that fits your schedule without calling the clinic.' },
  { icon: Shield, title: 'Data Protection', desc: 'Your records live in your account. Only you can open them with your login.' },
  { icon: Smartphone, title: 'Smart Notifications', desc: 'Get an alert when your appointment is confirmed or your queue turn is approaching.' },
];

const STEPS = [
  { step: 'Step 1 of 3 — Find Your Doctor', title: 'Find Your Doctor', desc: 'Browse available doctors, view their public queue status, and select the right medical professional for your needs.' },
  { step: 'Step 2 of 3 — Join or Book', title: 'Join or Book', desc: 'Join the live queue immediately for walk-in consultations, or book an appointment for a future date.' },
  { step: 'Step 3 of 3 — Track & Arrive', title: 'Track & Arrive', desc: 'Monitor your live position in the queue from your phone. Arrive at the clinic exactly when it is your turn.' },
];

export const LandingPage: React.FC = () => {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const openLogin = () => { setAuthMode('login'); setAuthOpen(true); };
  const openRegister = () => { setAuthMode('register'); setAuthOpen(true); };

  return (
    <GlobalLayout onLoginClick={openLogin} onRegisterClick={openRegister}>
      {/* ═══════ HERO SECTION ═══════ */}
      <Box data-testid="hero" sx={{
        pt: { xs: 6, md: 10 },
        pb: { xs: 8, md: 10 },
        bgcolor: '#ffffff',
      }}>
        <Container maxWidth="xl">
          <Grid container spacing={6} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <Typography variant="h1" sx={{
                fontWeight: 800,
                fontSize: { xs: '2.75rem', sm: '3.5rem', md: '4rem' },
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                mb: 3,
                color: '#0f172a'
              }}>
                Healthcare,<br />
                <Box component="span" sx={{ color: '#3b82f6' }}>Simplified.</Box>
              </Typography>

              <Typography variant="h6" sx={{
                color: '#475569',
                fontWeight: 400,
                lineHeight: 1.6,
                mb: 5,
                maxWidth: '90%',
                fontSize: { xs: '1.1rem', md: '1.25rem' }
              }}>
                Check the live queue, book a visit, find your doctor, and message the clinic.
              </Typography>

              <Button
                variant="contained"
                size="large"
                onClick={openRegister}
                endIcon={<ArrowRight size={20} />}
                sx={{
                  py: 1.5, px: 4,
                  borderRadius: 1,
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  bgcolor: '#3b82f6',
                  '&:hover': { bgcolor: '#2563eb' }
                }}
              >
                Register as Patient
              </Button>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 3 }}>
                <Typography variant="body2" sx={{ color: '#475569' }}>
                  Already have an account?{' '}
                  <Link component="button" type="button" onClick={openLogin} sx={{ color: '#3b82f6', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                    Sign In
                  </Link>
                </Typography>
                <Typography variant="body2" sx={{ color: '#475569' }}>
                  <Link href={APK_URL} target="_blank" rel="noopener noreferrer" sx={{ color: '#3b82f6', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                    Download App
                  </Link>
                </Typography>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Box id="queue">
                <QueueTicket />
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ═══════ FEATURES ═══════ */}
      <Box id="features" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <Container maxWidth="xl">
          <Box sx={{ mb: 6 }}>
            <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 800, letterSpacing: '-0.02em', mb: 2 }}>
              Healthcare, made straightforward.
            </Typography>
            <Typography variant="h6" sx={{ color: '#475569', fontWeight: 400, maxWidth: 700 }}>
              The portal does five things: show the live queue, book a visit, find a doctor, message the clinic, and keep your records in your account.
            </Typography>
          </Box>

          <Stack spacing={0}>
            {FEATURES.map((f) => (
              <Box key={f.title} sx={{ display: 'flex', gap: 2, py: 3, borderTop: '1px solid #e2e8f0' }}>
                <f.icon color="#0f172a" size={20} />
                <Box>
                  <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 700 }}>{f.title}</Typography>
                  <Typography variant="body1" sx={{ color: '#475569', lineHeight: 1.7 }}>{f.desc}</Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Container>
      </Box>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <Box id="workflow" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#ffffff' }}>
        <Container maxWidth="xl">
          <Box sx={{ mb: 6 }}>
            <Typography variant="subtitle2" sx={{ color: '#3b82f6', fontWeight: 700, mb: 1 }}>How it works</Typography>
            <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 800, letterSpacing: '-0.02em', mb: 2 }}>
              Your journey, simplified.
            </Typography>
            <Typography variant="h6" sx={{ color: '#475569', fontWeight: 400, maxWidth: 600 }}>
              Three steps: find your doctor, join the queue or book a visit, then track your turn.
            </Typography>
          </Box>

          <Stack spacing={0}>
            {STEPS.map((step) => (
              <Box key={step.title} sx={{ py: 3, borderTop: '1px solid #e2e8f0' }}>
                <Typography sx={{ color: '#3b82f6', fontWeight: 700, mb: 0.5 }}>{step.step}</Typography>
                <Typography variant="h5" sx={{ color: '#0f172a', fontWeight: 700, mb: 1 }}>{step.title}</Typography>
                <Typography variant="body1" sx={{ color: '#475569', lineHeight: 1.7 }}>{step.desc}</Typography>
              </Box>
            ))}
          </Stack>
        </Container>
      </Box>

      {/* ═══════ YOUR PRIVACY ═══════ */}
      <Box id="security" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <Container maxWidth="xl">
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" sx={{ color: '#3b82f6', fontWeight: 700, mb: 1 }}>Your privacy</Typography>
              <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 800, mb: 3, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                Your records stay in your account.
              </Typography>
              <Typography variant="body1" sx={{ color: '#475569', lineHeight: 1.8, fontSize: '1.1rem' }}>
                Your visits, queue place, and messages live in your account. Sign in to see them.
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                {[
                  { title: 'Sign in to see your records', desc: 'Your queue place, appointments, and messages open only after you sign in.' },
                  { title: 'Messages go to the clinic', desc: 'Your chat goes to the clinic team, not to other patients.' },
                  { title: 'Sign out any time', desc: 'Use Sign out in your dashboard when you are done, and sign back in with the same email and password.' },
                ].map((item) => (
                  <Box key={item.title} sx={{ display: 'flex', gap: 2 }}>
                    <CheckCircle2 color="#3b82f6" size={20} />
                    <Box>
                      <Typography variant="subtitle1" sx={{ color: '#0f172a', fontWeight: 700 }}>{item.title}</Typography>
                      <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.6 }}>{item.desc}</Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ═══════ ABOUT US ═══════ */}
      <Box id="about" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="subtitle2" sx={{ color: '#3b82f6', fontWeight: 700, mb: 1 }}>About GSY Pharma</Typography>
          <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 800, mb: 4, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
            Simplifying your healthcare journey.
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', mb: 3, lineHeight: 1.8, fontSize: '1.15rem' }}>
            GSY Pharma is the clinic&apos;s patient portal. Check the live queue, book a visit, find your doctor, and message the clinic.
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', lineHeight: 1.8, fontSize: '1.15rem' }}>
            It shows you your place in the queue, so you arrive when it is your turn — and it keeps your visits and messages in one place.
          </Typography>
        </Container>
      </Box>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </GlobalLayout>
  );
};
