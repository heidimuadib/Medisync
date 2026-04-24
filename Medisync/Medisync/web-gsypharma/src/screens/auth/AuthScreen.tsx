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
    } catch (err: any) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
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
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'background.default',
        py: 4
      }}>
      {/* Background Glows */}
      <Box 
        component="div"
        sx={{ 
          position: 'absolute', 
          width: 500, 
          height: 500, 
          borderRadius: '50%', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%)',
          zIndex: 0,
          pointerEvents: 'none'
        }}
      />

      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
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
              filter: 'drop-shadow(0 0 20px rgba(59, 130, 246, 0.4))'
            }}
            onClick={() => navigate('/')}
          />
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 900, 
              color: 'white', 
              mb: 1,
              cursor: 'pointer'
            }}
            onClick={() => navigate('/')}>
            GSY Pharma
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {isLogin ? 'Welcome back! Please login to your account.' : 'Create your account to get started.'}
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
                placeholder="John Doe" 
                fullWidth 
                required 
                variant="outlined"
                slotProps={{ inputLabel: { shrink: true } }}
              />
            )}
            
            <TextField 
              label="Email" 
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="you@example.com" 
              fullWidth 
              required 
              variant="outlined"
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField 
              label="Password" 
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="••••••••" 
              fullWidth 
              required 
              variant="outlined"
              slotProps={{ inputLabel: { shrink: true } }}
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
                background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
                fontWeight: 'bold'
              }}>
              {loading ? <CircularProgress size={24} color="inherit" /> : (isLogin ? 'Log In' : 'Create Account')}
            </Button>
          </Box>

          <Box component="div" sx={{ textAlign: 'center', mt: 4 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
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
                  color: 'primary.main', 
                  textDecoration: 'none', 
                  fontWeight: 600,
                  '&:hover': { textShadow: '0 0 8px rgba(59, 130, 246, 0.5)' }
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
