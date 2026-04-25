import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { GlobalLayout } from '../../layout/GlobalLayout';
import {
  Container, Box, Typography, Button, Paper, Stack, Grid,
  Dialog, DialogContent, TextField, Alert, CircularProgress, Link, IconButton, Chip, InputAdornment
} from '@mui/material';
import { Activity, Calendar, Users, Shield, Heart, Zap, ArrowRight, X, CheckCircle2, BarChart3, Database, Smartphone, MessageCircle, Eye, EyeOff } from 'lucide-react';
import { keyframes } from '@emotion/react';
import api from '../../api';

// ─── Animations ─────────────────────────────────────────────
const shimmer = keyframes`
  0% { background-position: 200% center; }
  100% { background-position: -200% center; }
`;

const float = keyframes`
  0% { transform: translateY(0px); }
  50% { transform: translateY(-15px); }
  100% { transform: translateY(0px); }
`;

const floatSlow = keyframes`
  0% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-25px) rotate(2deg); }
  100% { transform: translateY(0px) rotate(0deg); }
`;

const pulseGlow = keyframes`
  0% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
  100% { opacity: 0.3; transform: scale(1); }
`;

const slideUpFade = keyframes`
  from { opacity: 0; transform: translateY(40px); }
  to { opacity: 1; transform: translateY(0); }
`;


// ─── Common Styles ─────────────────────────────────────────────
const glassCard = {
  bgcolor: 'rgba(12, 19, 45, 0.4)',
  backdropFilter: 'blur(24px)',
  border: '1px solid rgba(255, 255, 255, 0.05)',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  borderRadius: 4,
};

const textGradient = {
  background: 'linear-gradient(to right, #60a5fa, #c084fc, #f472b6, #60a5fa)',
  backgroundSize: '200% auto',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  animation: `${shimmer} 4s linear infinite`,
};

const modernInput = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: '12px',
    transition: 'all 0.3s ease',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    '&:hover': {
      bgcolor: 'rgba(255, 255, 255, 0.04)',
      borderColor: 'rgba(59, 130, 246, 0.3)',
    },
    '&.Mui-focused': {
      bgcolor: 'rgba(59, 130, 246, 0.04)',
      borderColor: '#3b82f6',
      boxShadow: '0 0 0 4px rgba(59, 130, 246, 0.1)',
    },
    '& fieldset': { border: 'none' },
  },
  '& .MuiInputLabel-root': {
    color: 'rgba(255, 255, 255, 0.5)',
    '&.Mui-focused': { color: '#3b82f6' },
  },
  '& .MuiInputBase-input': {
    color: 'white',
    padding: '16px',
  }
};

// ─── Auth Modal ────────────────────────────────────────────────
type SignupStep = 'email' | 'verification' | 'password';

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          if (formData.password !== formData.confirmPassword) {
            throw new Error('Passwords do not match');
          }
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
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Something went wrong. Please try again.');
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
      } catch (err: any) {
        console.error('Google Auth Error:', err);
        setError(err.response?.data?.message || 'Google authentication failed. Please try again.');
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
            bgcolor: '#0a0f1d',
            backgroundImage: 'linear-gradient(to bottom, rgba(59,130,246,0.05), transparent)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 4,
            boxShadow: '0 24px 64px rgba(0,0,0,0.6), 0 0 120px rgba(59,130,246,0.15)',
            position: 'relative',
            overflow: 'hidden'
          }
        },
        backdrop: {
          sx: {
            bgcolor: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(12px)',
          }
        }
      }}
    >
      {/* Decorative Glow */}
      <Box sx={{
        position: 'absolute', top: -120, right: -120,
        width: 300, height: 300, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)',
        filter: 'blur(50px)', zIndex: 0, pointerEvents: 'none'
      }} />
      <Box sx={{
        position: 'absolute', bottom: -120, left: -120,
        width: 300, height: 300, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)',
        filter: 'blur(50px)', zIndex: 0, pointerEvents: 'none'
      }} />

      <DialogContent sx={{ p: { xs: 3, sm: 5 }, position: 'relative', zIndex: 1 }}>
        <IconButton 
          onClick={onClose} 
          sx={{ 
            position: 'absolute', top: 16, right: 16, 
            color: 'rgba(255,255,255,0.3)', 
            transition: 'all 0.2s',
            '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.05)' } 
          }}
        >
          <X size={20} />
        </IconButton>

        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box
            component="img"
            src="/gsypharma_logo.png"
            alt="Logo"
            sx={{ width: 48, height: 48, borderRadius: 2, mb: 2, filter: 'drop-shadow(0 0 10px rgba(59,130,246,0.3))' }}
          />
          <Typography variant="h4" sx={{ color: 'white', fontWeight: 900, mb: 1, letterSpacing: '-0.02em' }}>
            {isLogin ? 'Welcome Back' : signupStep === 'email' ? 'Create Account' : signupStep === 'verification' ? 'Verify Email' : 'Secure Account'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', maxWidth: '280px', mx: 'auto' }}>
            {isLogin ? 'Enter your details to access your patient portal' : signupStep === 'email' ? 'Join thousands of patients managing their health digitally' : signupStep === 'verification' ? `We sent a code to ${formData.email}` : 'Choose a strong password for your new account'}
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, position: 'relative', zIndex: 1 }}>
          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

          {isLogin ? (
            <>
              <TextField
                label="Email Address" name="email" type="email" value={formData.email}
                onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setError(null); }}
                fullWidth required variant="outlined" sx={modernInput}
              />
              <Box>
                <TextField
                  label="Password" name="password" type={showPassword ? 'text' : 'password'} value={formData.password}
                  onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setError(null); }}
                  fullWidth required variant="outlined" sx={modernInput}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            onMouseDown={(e) => e.preventDefault()}
                            edge="end"
                            sx={{ color: 'rgba(255,255,255,0.3)', mr: 0.5 }}
                          >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }
                  }}
                />
                <Box sx={{ textAlign: 'right', mt: 1 }}>
                  <Link component="button" type="button" sx={{ color: '#3b82f6', fontSize: '0.75rem', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                    Forgot Password?
                  </Link>
                </Box>
              </Box>
            </>
          ) : (
            <>
              {signupStep === 'email' && (
                <TextField
                  label="Email Address" name="email" type="email" value={formData.email}
                  onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setError(null); }}
                  fullWidth required variant="outlined" sx={modernInput}
                />
              )}
              {signupStep === 'verification' && (
                <TextField
                  label="Verification Code" name="code" value={formData.code}
                  onChange={(e) => { setFormData({ ...formData, code: e.target.value }); setError(null); }}
                  fullWidth required variant="outlined" placeholder="000 000" sx={modernInput}
                  slotProps={{
                    htmlInput: { style: { textAlign: 'center', letterSpacing: '8px', fontSize: '1.2rem', fontWeight: 800 } }
                  }}
                />
              )}
              {signupStep === 'password' && (
                <>
                  <TextField
                    label="New Password" name="password" type={showPassword ? 'text' : 'password'} value={formData.password}
                    onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setError(null); }}
                    fullWidth required variant="outlined" sx={modernInput}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              onMouseDown={(e) => e.preventDefault()}
                              edge="end"
                              sx={{ color: 'rgba(255,255,255,0.3)', mr: 0.5 }}
                            >
                              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />
                  <TextField
                    label="Confirm Password" name="confirmPassword" type={showPassword ? 'text' : 'password'} value={formData.confirmPassword}
                    onChange={(e) => { setFormData({ ...formData, confirmPassword: e.target.value }); setError(null); }}
                    fullWidth required variant="outlined" sx={modernInput}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              onMouseDown={(e) => e.preventDefault()}
                              edge="end"
                              sx={{ color: 'rgba(255,255,255,0.3)', mr: 0.5 }}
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
              py: 1.5, mt: 1, borderRadius: 2, fontWeight: 700, fontSize: '1rem',
              background: 'linear-gradient(to right, #2563eb, #3b82f6)',
              textTransform: 'none',
              boxShadow: '0 4px 20px rgba(37, 99, 235, 0.4)',
              '&:hover': { background: 'linear-gradient(to right, #1d4ed8, #2563eb)', boxShadow: '0 6px 24px rgba(37, 99, 235, 0.6)' }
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
                <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(255,255,255,0.1)' }} />
                <Typography sx={{ mx: 2, color: 'text.secondary', fontSize: '0.85rem', fontWeight: 600 }}>OR</Typography>
                <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(255,255,255,0.1)' }} />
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
                  borderRadius: 2,
                  fontWeight: 600,
                  fontSize: '1rem',
                  color: 'white',
                  borderColor: 'rgba(255,255,255,0.2)',
                  textTransform: 'none',
                  bgcolor: 'rgba(255,255,255,0.02)',
                  display: 'flex',
                  gap: 1.5,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.4)' }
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
              sx={{ color: '#60a5fa', textDecoration: 'none', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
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
export const LandingPage: React.FC = () => {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const openLogin = () => { setAuthMode('login'); setAuthOpen(true); };
  const openRegister = () => { setAuthMode('register'); setAuthOpen(true); };

  return (
    <GlobalLayout onLoginClick={openLogin} onRegisterClick={openRegister}>
      {/* ═══════ HERO SECTION ═══════ */}
      <Box sx={{
        pt: { xs: 12, md: 10 },
        pb: { xs: 10, md: 10 },
        position: 'relative',
        zIndex: 1,
        overflow: 'hidden',
        bgcolor: '#040914',
        minHeight: '100vh', // Full screen
        display: 'flex',
        alignItems: 'center'
      }}>
        {/* Background Gradients */}
        <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
          <Box sx={{ position: 'absolute', top: '-10%', left: '-10%', width: '50vw', height: '50vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 60%)', filter: 'blur(80px)', animation: `${pulseGlow} 8s ease-in-out infinite` }} />
          <Box sx={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '60vw', height: '60vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 60%)', filter: 'blur(80px)', animation: `${pulseGlow} 10s ease-in-out infinite reverse` }} />
        </Box>

        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={8} sx={{ alignItems: 'center' }}>
            {/* Left Content */}
            <Grid size={{ xs: 12, lg: 6 }}>
              <Box sx={{ position: 'relative', zIndex: 1, animation: `${slideUpFade} 1s cubic-bezier(0.16, 1, 0.3, 1) both` }}>
                <Chip
                  label="Powered by GSY Pharma"
                  icon={<Box component="img" src="/gsypharma_logo.png" sx={{ width: 20, height: 20, borderRadius: '50%' }} />}
                  sx={{
                    bgcolor: 'rgba(59,130,246,0.05)',
                    backdropFilter: 'blur(10px)',
                    color: '#93c5fd',
                    border: '1px solid rgba(59,130,246,0.2)',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    py: 2.5,
                    px: 1,
                    mb: 4,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      bgcolor: 'rgba(59,130,246,0.1)',
                      borderColor: 'rgba(59,130,246,0.4)',
                      transform: 'translateY(-2px)'
                    },
                    '& .MuiChip-icon': { color: '#60a5fa', ml: 1 }
                  }}
                />
                <Typography variant="h1" sx={{
                  fontWeight: 900,
                  fontSize: { xs: '3.5rem', sm: '4.5rem', md: '5.5rem', lg: '6rem' },
                  lineHeight: 1.05,
                  letterSpacing: '-0.04em',
                  mb: 3,
                  color: 'white'
                }}>
                  Healthcare,<br />
                  <Box component="span" sx={textGradient}>Simplified.</Box>
                </Typography>

                <Typography variant="h6" sx={{
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 400,
                  lineHeight: 1.6,
                  mb: 5,
                  maxWidth: '90%',
                  fontSize: { xs: '1.1rem', md: '1.25rem' }
                }}>
                  Welcome to the GSY Pharma modern healthcare portal. Track your queue in real-time, book appointments effortlessly, and connect with your doctors seamlessly.
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={openRegister}
                    endIcon={<ArrowRight size={20} />}
                    sx={{
                      py: 1.8, px: 4.5,
                      borderRadius: 8,
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      textTransform: 'none',
                      background: 'linear-gradient(to right, #3b82f6, #8b5cf6)',
                      boxShadow: '0 8px 32px rgba(99, 102, 241, 0.4)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 12px 48px rgba(99, 102, 241, 0.6)',
                        background: 'linear-gradient(to right, #2563eb, #7c3aed)'
                      }
                    }}
                  >
                    Register as Patient
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={openLogin}
                    sx={{
                      py: 1.8, px: 4.5,
                      borderRadius: 8,
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      color: 'rgba(255,255,255,0.9)',
                      borderColor: 'rgba(255,255,255,0.15)',
                      bgcolor: 'rgba(255,255,255,0.02)',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.08)',
                        borderColor: 'rgba(255,255,255,0.4)',
                        color: 'white',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
                      }
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    component="a"
                    href="https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk"
                    target="_blank"
                    rel="noopener noreferrer"
                    startIcon={<Smartphone size={20} />}
                    sx={{
                      py: 1.8, px: 4.5,
                      borderRadius: 8,
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      color: '#22c55e',
                      borderColor: 'rgba(34,197,94,0.3)',
                      bgcolor: 'rgba(34,197,94,0.05)',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        bgcolor: 'rgba(34,197,94,0.15)',
                        borderColor: 'rgba(34,197,94,0.5)',
                        color: '#4ade80',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 32px rgba(34,197,94,0.3)'
                      }
                    }}
                  >
                    Download App
                  </Button>
                </Stack>

                <Box sx={{ mt: 6, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Stack direction="row" spacing={-1.5}>
                    {[1, 2, 3, 4].map(i => (
                      <Box key={i} sx={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid #040914', bgcolor: `rgba(59,130,246,0.${i+2})`, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                        <Users size={18} color={`rgba(255,255,255,0.${i + 5})`} />
                      </Box>
                    ))}
                  </Stack>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 500, fontSize: '0.95rem', lineHeight: 1.4 }}>
                    Join our <Box component="span" sx={{ color: 'white', fontWeight: 700 }}>growing community</Box> of patients experiencing<br/> the future of healthcare.
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Right Content - Abstract Dashboard Visual */}
            <Grid size={{ xs: 12, lg: 6 }} sx={{ display: { xs: 'none', lg: 'block' } }}>
              <Box sx={{ position: 'relative', height: '600px', width: '100%', animation: `${slideUpFade} 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both` }}>

                {/* Main Dashboard Panel */}
                <Paper sx={{
                  ...glassCard,
                  position: 'absolute', top: '5%', right: '5%', width: '90%', height: '80%',
                  p: 3,
                  animation: `${floatSlow} 8s ease-in-out infinite`,
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  borderLeft: '1px solid rgba(255,255,255,0.1)'
                }}>
                  <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#ef4444' }} />
                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#eab308' }} />
                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#22c55e' }} />
                  </Box>
                  <Stack spacing={2}>
                    <Box sx={{ height: 60, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', px: 2, gap: 2 }}>
                      <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Activity color="#60a5fa" size={20} /></Box>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ width: '40%', height: 12, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 4, mb: 1 }} />
                        <Box sx={{ width: '25%', height: 8, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 4 }} />
                      </Box>
                    </Box>
                    <Box sx={{ height: 60, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', px: 2, gap: 2 }}>
                      <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: 'rgba(168,85,247,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar color="#c084fc" size={20} /></Box>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ width: '60%', height: 12, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 4, mb: 1 }} />
                        <Box sx={{ width: '30%', height: 8, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 4 }} />
                      </Box>
                    </Box>
                    <Box sx={{ height: 120, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', p: 2 }}>
                      <Box sx={{ width: '30%', height: 14, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 4, mb: 2 }} />
                      <Box sx={{ display: 'flex', gap: 2, height: 60, alignItems: 'flex-end' }}>
                        {[40, 70, 45, 90, 60, 80].map((h, i) => <Box key={i} sx={{ flex: 1, height: `${h}%`, bgcolor: 'rgba(59,130,246,0.2)', borderRadius: '4px 4px 0 0' }} />)}
                      </Box>
                    </Box>
                  </Stack>
                </Paper>

                {/* Floating Elements */}
                <Paper sx={{
                  ...glassCard,
                  position: 'absolute', bottom: '5%', left: '-10%', width: 220, p: 2.5,
                  animation: `${float} 5s ease-in-out infinite 1s`,
                  bgcolor: 'rgba(12, 19, 45, 0.6)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
                }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px rgba(16,185,129,0.3)' }}>
                      <CheckCircle2 color="white" />
                    </Box>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Queue Status</Typography>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 800 }}>Fully Cleared</Typography>
                    </Box>
                  </Stack>
                </Paper>

                <Paper sx={{
                  ...glassCard,
                  position: 'absolute', top: '20%', left: '-15%', width: 240, p: 2.5,
                  animation: `${float} 6s ease-in-out infinite 0.5s`,
                  bgcolor: 'rgba(12, 19, 45, 0.6)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
                }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 48, height: 48, borderRadius: 3, background: 'linear-gradient(135deg, #f59e0b, #d97706)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px rgba(245,158,11,0.3)' }}>
                      <Calendar color="white" />
                    </Box>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Appointments</Typography>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 800 }}>Book Instantly</Typography>
                    </Box>
                  </Stack>
                </Paper>

                <Paper sx={{
                  ...glassCard,
                  position: 'absolute', bottom: '25%', right: '-5%', width: 230, p: 2.5,
                  animation: `${float} 7s ease-in-out infinite 1.5s`,
                  bgcolor: 'rgba(12, 19, 45, 0.6)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
                }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 48, height: 48, borderRadius: 3, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 16px rgba(59,130,246,0.3)' }}>
                      <MessageCircle color="white" />
                    </Box>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Direct Chat</Typography>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 800 }}>Connect Now</Typography>
                    </Box>
                  </Stack>
                </Paper>

              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ═══════ BENTO BOX FEATURES ═══════ */}
      <Box id="features" sx={{ py: { xs: 10, md: 16 }, bgcolor: '#020617', position: 'relative' }}>
        <Container maxWidth="xl">
          <Box sx={{ textAlign: 'center', mb: 10 }}>
            <Typography variant="h2" sx={{ color: 'white', fontWeight: 900, letterSpacing: '-0.02em', mb: 2 }}>
              Healthcare, <Box component="span" sx={{ color: '#60a5fa' }}>redefined.</Box>
            </Typography>
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 400, maxWidth: 700, mx: 'auto' }}>
              We've stripped away the complexity of traditional hospital visits to give you a healthcare experience that is fast, transparent, and patient-first.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {/* Main Feature */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Paper sx={{ ...glassCard, p: 5, height: '100%', minHeight: 400, position: 'relative', overflow: 'hidden', '&:hover .feature-icon': { transform: 'scale(1.1) rotate(5deg)' } }}>
                <Box sx={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', background: 'radial-gradient(ellipse at right, rgba(59,130,246,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
                <Box className="feature-icon" sx={{ width: 64, height: 64, borderRadius: 4, bgcolor: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 4, transition: 'transform 0.3s ease', border: '1px solid rgba(59,130,246,0.3)' }}>
                  <Zap color="#60a5fa" size={32} />
                </Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 800, mb: 2 }}>Real-time Queue Status</Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem', maxWidth: 500, lineHeight: 1.7 }}>
                  No more wondering when it's your turn. Track your live queue position directly from your phone and arrive just in time for your consultation.
                </Typography>
              </Paper>
            </Grid>

            {/* Side Feature */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper sx={{ ...glassCard, p: 5, height: '100%', position: 'relative', overflow: 'hidden', '&:hover .feature-icon': { transform: 'scale(1.1) rotate(-5deg)' } }}>
                <Box sx={{ position: 'absolute', top: 0, right: 0, width: '100%', height: '100%', background: 'radial-gradient(circle at top right, rgba(168,85,247,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
                <Box className="feature-icon" sx={{ width: 64, height: 64, borderRadius: 4, bgcolor: 'rgba(168,85,247,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 4, transition: 'transform 0.3s ease', border: '1px solid rgba(168,85,247,0.3)' }}>
                  <MessageCircle color="#c084fc" size={32} />
                </Box>
                <Typography variant="h5" sx={{ color: 'white', fontWeight: 800, mb: 2 }}>Direct Clinic Chat</Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
                  Need to ask a quick question before your visit? Use our secure chat feature to communicate directly with clinic staff anytime.
                </Typography>
              </Paper>
            </Grid>

            {/* Bottom 3 Features */}
            {[
              { icon: Calendar, color: '#10b981', title: 'Instant Appointments', desc: 'Book and manage your clinic visits effortlessly. Choose the perfect time slot that fits your schedule without calling.' },
              { icon: Shield, color: '#f43f5e', title: 'Data Protection', desc: 'Your medical privacy is our top priority. We use advanced encryption to keep your data safe.' },
              { icon: Smartphone, color: '#eab308', title: 'Smart Notifications', desc: 'Never miss an update. Get instant alerts when your appointment is confirmed or your queue turn is approaching.' }
            ].map((f, i) => (
              <Grid size={{ xs: 12, md: 4 }} key={i}>
                <Paper sx={{ ...glassCard, p: 4, height: '100%', transition: 'all 0.3s ease', '&:hover': { transform: 'translateY(-5px)', borderColor: `rgba(255,255,255,0.1)`, boxShadow: `0 12px 40px ${f.color}20` } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                    <Box sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: `${f.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <f.icon color={f.color} size={24} />
                    </Box>
                    <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>{f.title}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.7, fontSize: '1rem' }}>{f.desc}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* ═══════ WORKFLOW SECTION ═══════ */}
      <Box id="workflow" sx={{ py: { xs: 10, md: 16 }, bgcolor: '#020617', position: 'relative', overflow: 'hidden' }}>
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ textAlign: 'center', mb: 10 }}>
            <Typography variant="subtitle2" sx={{ color: '#10b981', textTransform: 'uppercase', letterSpacing: '2px', mb: 2 }}>How It Works</Typography>
            <Typography variant="h2" sx={{ color: 'white', fontWeight: 900, letterSpacing: '-0.02em', mb: 2 }}>
              Your journey, <Box component="span" sx={{ color: '#10b981' }}>simplified.</Box>
            </Typography>
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 400, maxWidth: 600, mx: 'auto' }}>
              We've designed a seamless 3-step process so you spend less time waiting and more time focusing on your health.
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {[
              { num: '01', title: 'Find Your Doctor', desc: 'Browse available doctors, view their public queue status, and select the right medical professional for your needs.' },
              { num: '02', title: 'Join or Book', desc: 'Join the live queue immediately for walk-in consultations, or securely book an appointment for a future date.' },
              { num: '03', title: 'Track & Arrive', desc: 'Monitor your live position in the queue from your phone. Arrive at the clinic exactly when it is your turn.' }
            ].map((step, i) => (
              <Grid size={{ xs: 12, md: 4 }} key={i}>
                <Paper sx={{ ...glassCard, p: 5, height: '100%', position: 'relative', overflow: 'hidden', transition: 'all 0.3s', '&:hover': { transform: 'translateY(-8px)', borderColor: 'rgba(16,185,129,0.3)', boxShadow: '0 20px 40px rgba(16,185,129,0.1)' } }}>
                  <Typography variant="h1" sx={{ color: 'rgba(255,255,255,0.05)', fontWeight: 900, position: 'absolute', top: -10, right: 10, fontSize: '8rem', lineHeight: 1 }}>
                    {step.num}
                  </Typography>
                  <Box sx={{ position: 'relative', zIndex: 1 }}>
                    <Typography variant="h5" sx={{ color: 'white', fontWeight: 800, mb: 2, mt: 4 }}>{step.title}</Typography>
                    <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>{step.desc}</Typography>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* ═══════ SECURITY SECTION ═══════ */}
      <Box id="security" sx={{ py: { xs: 10, md: 16 }, bgcolor: '#040914', borderTop: '1px solid rgba(255,255,255,0.05)', position: 'relative', overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '100%', height: '100%', background: 'radial-gradient(circle, rgba(244,63,94,0.1) 0%, transparent 60%)', zIndex: 0, pointerEvents: 'none' }} />
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={8} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Box sx={{ position: 'relative', height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Box sx={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(244,63,94,0.2) 0%, transparent 70%)', animation: `${pulseGlow} 4s ease-in-out infinite` }} />
                <Box sx={{ width: 140, height: 140, borderRadius: '50%', bgcolor: 'rgba(244,63,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(244,63,94,0.3)', backdropFilter: 'blur(10px)', zIndex: 1 }}>
                  <Shield color="#f43f5e" size={64} />
                </Box>
                {/* Floating mini shields */}
                <Box sx={{ position: 'absolute', top: '20%', right: '20%', width: 48, height: 48, borderRadius: '50%', bgcolor: 'rgba(244,63,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(244,63,94,0.2)', animation: `${float} 6s ease-in-out infinite 1s` }}><Shield color="#f43f5e" size={24} /></Box>
                <Box sx={{ position: 'absolute', bottom: '20%', left: '20%', width: 56, height: 56, borderRadius: '50%', bgcolor: 'rgba(244,63,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(244,63,94,0.2)', animation: `${float} 5s ease-in-out infinite 0.5s` }}><Shield color="#f43f5e" size={28} /></Box>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" sx={{ color: '#f43f5e', textTransform: 'uppercase', letterSpacing: '2px', mb: 2 }}>Bank-Grade Security</Typography>
              <Typography variant="h2" sx={{ color: 'white', fontWeight: 800, mb: 4, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                Your health data,<br/> strictly protected.
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', mb: 4, lineHeight: 1.8, fontSize: '1.1rem' }}>
                We understand that medical information is highly sensitive. That is why GSY Pharma employs enterprise-level, end-to-end encryption for all patient records, test results, and communications. 
              </Typography>
              
              <Stack spacing={3}>
                {[
                  { title: 'End-to-End Encryption', desc: 'All data transmitted between your device and our servers is fully encrypted.' },
                  { title: 'Secure Access Control', desc: 'Strict authentication protocols ensure only you and your authorized doctors can view your medical history.' },
                  { title: 'Constant Monitoring', desc: 'Our infrastructure is monitored 24/7 to prevent unauthorized access and protect against digital threats.' }
                ].map((item, idx) => (
                  <Box key={idx} sx={{ display: 'flex', gap: 2 }}>
                    <Box sx={{ mt: 0.5 }}>
                      <CheckCircle2 color="#f43f5e" size={20} />
                    </Box>
                    <Box>
                      <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 700 }}>{item.title}</Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>{item.desc}</Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ═══════ ABOUT US SECTION ═══════ */}
      <Box id="about" sx={{ py: { xs: 10, md: 16 }, bgcolor: '#040914', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="subtitle2" sx={{ color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '2px', mb: 2 }}>About GSY Pharma</Typography>
          <Typography variant="h3" sx={{ color: 'white', fontWeight: 800, mb: 4, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
            Simplifying your healthcare journey.
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.8, fontSize: '1.15rem' }}>
            GSY Pharma is a digital healthcare platform designed to modernize clinic visits and improve patient access to healthcare services. Our system allows patients to track their live queue status, easily book appointments, and communicate directly with clinic staff.
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.8, fontSize: '1.15rem' }}>
            By integrating modern technology with reliable data security, GSY Pharma helps reduce waiting times and creates a more efficient, transparent, and seamless healthcare experience for everyone.
          </Typography>
        </Container>
      </Box>



      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </GlobalLayout>
  );
};
