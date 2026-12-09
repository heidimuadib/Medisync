import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Link,
  Alert,
  CircularProgress
} from '@mui/material';
import api from '../../api';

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

export const AuthScreen: React.FC<{ initialMode?: 'login' | 'register' }> = ({ initialMode = 'login' }) => {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const response = await api.post('/auth/login', {
          email: formData.email,
          password: formData.password
        });

        const { token, user } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));

        // Role-based redirection
        if (user.role === 'STAFF') navigate('/staff/dashboard');
        else if (user.role === 'DOCTOR') navigate('/doctor/dashboard');
        else navigate('/patient/dashboard');
      } else {
        await api.post('/auth/register', {
          name: formData.name,
          email: formData.email,
          password: formData.password
        });
        setIsLogin(true); // Switch to login after successful registration
        setError('Registration successful! Please log in.');
      }
    } catch (err: unknown) {
      if (serverStatus(err) === 401) {
        setError('Incorrect email or password. Check both and try again.');
      } else {
        setError(
          serverMessage(err) ||
            (isLogin
              ? "We couldn't sign you in. Check your connection and try again."
              : "We couldn't create your account. Check your connection and try again."),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      component="div"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#ffffff',
        py: 4
      }}>

      <Container maxWidth="xs">
        <Box component="div" sx={{ textAlign: 'center', mb: 4 }}>
          <Box
            component="img"
            src="/gsypharma_logo.png"
            alt="GSY Pharma Logo"
            sx={{
              width: 80,
              height: 80,
              mb: 2,
              mx: 'auto',
              display: 'block',
              cursor: 'pointer',
            }}
            onClick={() => navigate('/')}
          />
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              color: '#0f172a',
              mb: 1,
              cursor: 'pointer'
            }}
            onClick={() => navigate('/')}>
            GSY Pharma
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            {isLogin ? 'Enter your email and password to continue.' : 'Enter your details to create your account.'}
          </Typography>
        </Box>

        <Paper component="div" sx={{ p: 4 }}>
          {error && (
            <Alert
              severity={error.includes('successful') ? 'success' : 'error'}
              sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {!isLogin && (
              <TextField
                label="Full Name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                autoComplete="name"
                fullWidth
                required
                variant="outlined"
              />
            )}

            <TextField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              autoComplete="email"
              fullWidth
              required
              variant="outlined"
            />

            <TextField
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              fullWidth
              required
              variant="outlined"
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={loading}
              sx={{
                py: 1.5,
                mt: 1,
                bgcolor: '#3b82f6',
                fontWeight: 700,
                '&:hover': { bgcolor: '#2563eb' }
              }}>
              {loading ? <CircularProgress size={24} color="inherit" /> : (isLogin ? 'Log In' : 'Create Account')}
            </Button>
          </Box>

          <Box component="div" sx={{ textAlign: 'center', mt: 4 }}>
            <Typography variant="body2" sx={{ color: '#475569' }}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => {
                   setIsLogin(!isLogin);
                   setError(null);
                }}
                sx={{
                  color: '#3b82f6',
                  textDecoration: 'none',
                  fontWeight: 600,
                  '&:hover': { textDecoration: 'underline' }
                }}>
                {isLogin ? 'Sign up' : 'Log in'}
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};
