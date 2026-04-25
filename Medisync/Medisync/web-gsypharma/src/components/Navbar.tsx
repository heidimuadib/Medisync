import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Box, Button as MuiButton, Typography, Stack } from '@mui/material';

interface NavbarProps {
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onLoginClick, onRegisterClick }) => {
  const navigate = useNavigate();

  const handleLogin = () => {
    if (onLoginClick) onLoginClick();
    else navigate('/login');
  };

  const handleRegister = () => {
    if (onRegisterClick) onRegisterClick();
    else navigate('/register');
  };

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 48px)',
        maxWidth: 1200,
        bgcolor: 'rgba(12, 19, 45, 0.5)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 8,
        px: 2,
        py: 0.5
      }}>
      <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 1.5 }} onClick={() => navigate('/')}>
          <Box
            component="img"
            src="/gsypharma_logo.png"
            alt="GSY Pharma Logo"
            sx={{ width: 40, height: 40, borderRadius: 1.5, objectFit: 'contain' }}
          />
          <Typography
            variant="h5"
            component="div"
            sx={{ fontWeight: 900, color: 'white', letterSpacing: '-0.5px' }}>
            GSY Pharma
          </Typography>
        </Box>

        {/* Links (Hidden on Mobile) */}
        <Stack direction="row" spacing={4} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
          <Typography component="a" href="#features" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 14, fontWeight: 600, '&:hover': { color: 'white' }, transition: 'color 0.2s' }}>Platform</Typography>
          <Typography component="a" href="#workflow" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 14, fontWeight: 600, '&:hover': { color: 'white' }, transition: 'color 0.2s' }}>Workflow</Typography>
          <Typography component="a" href="#security" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 14, fontWeight: 600, '&:hover': { color: 'white' }, transition: 'color 0.2s' }}>Security</Typography>
          <Typography component="a" href="#about" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 14, fontWeight: 600, '&:hover': { color: 'white' }, transition: 'color 0.2s' }}>About Us</Typography>
          <Typography
            component="a"
            href="https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk"
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              color: '#4ade80',
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 700,
              '&:hover': { color: '#22c55e' },
              transition: 'color 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            📱 Download App
          </Typography>
        </Stack>

        {/* Actions */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <MuiButton
            variant="text"
            onClick={handleLogin}
            sx={{
              color: 'rgba(255,255,255,0.8)',
              fontWeight: 600,
              fontSize: 14,
              textTransform: 'none',
              px: 2,
              '&:hover': { color: 'white', bgcolor: 'transparent', textShadow: '0 0 10px rgba(255,255,255,0.3)' }
            }}>
            Log In
          </MuiButton>
          <MuiButton
            variant="contained"
            onClick={handleRegister}
            sx={{
              borderRadius: 8,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 14,
              px: 2.5,
              background: 'linear-gradient(to right, #3b82f6, #8b5cf6)',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
              transition: 'all 0.2s',
              '&:hover': {
                background: 'linear-gradient(to right, #2563eb, #7c3aed)',
                boxShadow: '0 6px 20px rgba(99, 102, 241, 0.6)',
                transform: 'translateY(-1px)'
              }
            }}>
            Get Started
          </MuiButton>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
