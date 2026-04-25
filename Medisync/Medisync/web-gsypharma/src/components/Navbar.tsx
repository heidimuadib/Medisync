import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Box, Button as MuiButton, Typography, Stack, IconButton, Drawer, List, ListItem, ListItemButton, ListItemText, useTheme, useMediaQuery } from '@mui/material';
import { Menu as MenuIcon, X as CloseIcon, Smartphone } from 'lucide-react';

interface NavbarProps {
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onLoginClick, onRegisterClick }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [activeSection, setActiveSection] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { id: 'features', label: 'Features' },
    { id: 'workflow', label: 'Workflow' },
    { id: 'security', label: 'Security' },
    { id: 'about', label: 'About Us' }
  ];

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['features', 'workflow', 'security', 'about'];
      
      // If at the very top, clear active section
      if (window.scrollY < 200) {
        setActiveSection('');
        return;
      }

      // Check which section is currently active
      for (let i = sections.length - 1; i >= 0; i--) {
        const element = document.getElementById(sections[i]);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 250) {
            setActiveSection(sections[i]);
            return;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // check on mount
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogin = () => {
    if (onLoginClick) onLoginClick();
    else navigate('/login');
  };

  const handleRegister = () => {
    if (onRegisterClick) onRegisterClick();
    else navigate('/register');
    setDrawerOpen(false);
  };

  const toggleDrawer = (open: boolean) => (event: React.KeyboardEvent | React.MouseEvent) => {
    if (event.type === 'keydown' && ((event as React.KeyboardEvent).key === 'Tab' || (event as React.KeyboardEvent).key === 'Shift')) {
      return;
    }
    setDrawerOpen(open);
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
        maxWidth: 1536,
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
            sx={{ width: { xs: 32, md: 40 }, height: { xs: 32, md: 40 }, borderRadius: 1.5, objectFit: 'contain' }}
          />
          <Typography
            variant="h5"
            component="div"
            sx={{ 
              fontWeight: 900, 
              color: 'white', 
              letterSpacing: '-0.5px',
              fontSize: { xs: '1.2rem', md: '1.5rem' } 
            }}>
            GSY Pharma
          </Typography>
        </Box>

        {/* Links (Hidden on Mobile) */}
        <Stack direction="row" spacing={4} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
          {navItems.map((item) => (
            <Typography
              key={item.id}
              component="a"
              href={`#${item.id}`}
              onClick={() => setActiveSection(item.id)}
              sx={{
                color: activeSection === item.id ? 'white' : 'text.secondary',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: activeSection === item.id ? 700 : 600,
                position: 'relative',
                '&:hover': { color: 'white' },
                transition: 'all 0.2s',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: -6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: activeSection === item.id ? '20px' : '0px',
                  height: '2px',
                  bgcolor: '#3b82f6',
                  borderRadius: 2,
                  transition: 'width 0.3s ease',
                }
              }}
            >
              {item.label}
            </Typography>
          ))}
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
          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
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

          {/* Burger Menu Button (Mobile Only) */}
          <IconButton
            onClick={toggleDrawer(true)}
            sx={{ 
              display: { xs: 'flex', md: 'none' },
              color: 'white',
              bgcolor: 'rgba(255,255,255,0.05)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' }
            }}
          >
            <MenuIcon size={24} />
          </IconButton>
        </Stack>
      </Toolbar>

      {/* Mobile Navigation Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={toggleDrawer(false)}
        slotProps={{
          paper: {
            sx: {
              width: 280,
              bgcolor: '#040914',
              backgroundImage: 'none',
              borderLeft: '1px solid rgba(255,255,255,0.08)',
              p: 3
            }
          }
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h6" sx={{ color: 'white', fontWeight: 900 }}>Menu</Typography>
          <IconButton onClick={toggleDrawer(false)} sx={{ color: 'rgba(255,255,255,0.5)' }}>
            <CloseIcon size={24} />
          </IconButton>
        </Box>

        <List sx={{ mb: 4 }}>
          {navItems.map((item) => (
            <ListItem key={item.id} disablePadding sx={{ mb: 1 }}>
              <ListItemButton 
                component="a" 
                href={`#${item.id}`} 
                onClick={() => {
                  setActiveSection(item.id);
                  setDrawerOpen(false);
                }}
                sx={{ 
                  borderRadius: 2,
                  bgcolor: activeSection === item.id ? 'rgba(59,130,246,0.1)' : 'transparent',
                  color: activeSection === item.id ? '#60a5fa' : 'rgba(255,255,255,0.7)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', color: 'white' }
                }}
              >
                <ListItemText 
                  primary={item.label} 
                  slotProps={{
                    primary: { sx: { fontWeight: activeSection === item.id ? 700 : 500 } }
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
          <ListItem disablePadding>
            <ListItemButton 
              component="a"
              href="https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk"
              target="_blank"
              sx={{ 
                borderRadius: 2,
                color: '#4ade80',
                '&:hover': { bgcolor: 'rgba(74,222,128,0.05)', color: '#22c55e' }
              }}
            >
              <Smartphone size={20} style={{ marginRight: 12 }} />
              <ListItemText 
                primary="Download App" 
                slotProps={{
                  primary: { sx: { fontWeight: 700 } }
                }} 
              />
            </ListItemButton>
          </ListItem>
        </List>

        <Stack spacing={2}>
          <MuiButton
            fullWidth
            variant="outlined"
            onClick={handleLogin}
            sx={{
              py: 1.5,
              borderRadius: 3,
              textTransform: 'none',
              borderColor: 'rgba(255,255,255,0.1)',
              color: 'white',
              '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.05)' }
            }}
          >
            Log In
          </MuiButton>
          <MuiButton
            fullWidth
            variant="contained"
            onClick={handleRegister}
            sx={{
              py: 1.5,
              borderRadius: 3,
              textTransform: 'none',
              background: 'linear-gradient(to right, #3b82f6, #8b5cf6)',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
              fontWeight: 700
            }}
          >
            Get Started
          </MuiButton>
        </Stack>
      </Drawer>
    </AppBar>
  );
};
