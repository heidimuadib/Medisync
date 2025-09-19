import { Typography, Container, Box, TextField, Button } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      // SECURITY: Allow ADMIN, INVENTORY_ADMIN, and POS_ADMIN to access web interface
      if (user.role !== 'ADMIN' && user.role !== 'INVENTORY_ADMIN' && user.role !== 'POS_ADMIN') {
        setError('Access denied. This interface is for administrators only. Patients and doctors should use the mobile app.');
        return;
      }
      
      localStorage.setItem('access_token', token);
      login(user, token);
      
      // Route by role
      if (user.role === 'INVENTORY_ADMIN') {
        navigate('/inventory/dashboard');
      } else if (user.role === 'POS_ADMIN') {
        navigate('/pos');
      } else {
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError('Failed to login. Please check your credentials.');
    }
  };

  return (
    <Container maxWidth="xs">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Admin Access Only
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
          This interface is for system administrators only.
          <br />
          Patients and doctors should use the mobile app.
        </Typography>
        {error && <Typography color="error">{error}</Typography>}
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="Email Address"
            name="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Password"
            type="password"
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
          >
            Sign In
          </Button>
        </Box>
      </Box>
    </Container>
  );
};

export default LoginPage;
