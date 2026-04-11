import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Box, Button as MuiButton, Typography, Stack } from '@mui/material';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();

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
        <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/')}>
          <Typography 
            variant="h5" 
            component="div" 
            sx={{ fontWeight: 'bold', color: 'white', textShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}>
            MediSync
          </Typography>
        </Box>

        {/* Links (Hidden on Mobile) */}
        <Stack direction="row" spacing={4} sx={{ display: { xs: 'none', md: 'flex' } }}>
          <Typography component="a" href="#features" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 15, fontWeight: 500, '&:hover': { color: 'white' } }}>Features</Typography>
          <Typography component="a" href="#workflow" sx={{ color: 'text.secondary', textDecoration: 'none', fontSize: 15, fontWeight: 500, '&:hover': { color: 'white' } }}>How it Works</Typography>
        </Stack>

        {/* Actions */}
        <Stack direction="row" spacing={2}>
          <MuiButton 
            variant="outlined" 
            size="small"
            onClick={() => navigate('/login')}
            sx={{ borderColor: 'rgba(255,255,255,0.2)', color: 'white', '&:hover': { borderColor: 'primary.main', bgcolor: 'rgba(59,130,246,0.1)' } }}>
            Log In
          </MuiButton>
          <MuiButton 
            variant="contained" 
            size="small"
            onClick={() => navigate('/register')}
            sx={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)' }}>
            Get Started
          </MuiButton>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
