import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Box, Button as MuiButton, Typography, Stack, IconButton, Drawer, List, ListItem, ListItemButton, ListItemText } from '@mui/material';
import { Menu as MenuIcon, X as CloseIcon, Smartphone } from 'lucide-react';

interface NavbarProps {
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

const APK_URL = 'https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk';

export const Navbar: React.FC<NavbarProps> = ({ onLoginClick, onRegisterClick }) => {
  const navigate = useNavigate();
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
      position="sticky"
      elevation={0}
      sx={{
        top: 0,
        left: 0,
        width: '100%',
        bgcolor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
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
              color: '#0f172a',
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
                color: activeSection === item.id ? '#0f172a' : '#475569',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: activeSection === item.id ? 700 : 600,
                position: 'relative',
                '&:hover': { color: '#0f172a' },
                transition: 'color 0.2s',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: -6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: activeSection === item.id ? '20px' : '0px',
                  height: '2px',
                  bgcolor: '#3b82f6',
                  borderRadius: 1.5,
                  transition: 'width 0.3s ease',
                }
              }}
            >
              {item.label}
            </Typography>
          ))}
          <Typography
            component="a"
            href={APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              color: '#3b82f6',
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 700,
              '&:hover': { color: '#2563eb' },
              transition: 'color 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            Download App
          </Typography>
        </Stack>

        {/* Actions */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
            <MuiButton
              variant="text"
              onClick={handleLogin}
              sx={{
                color: '#475569',
                fontWeight: 600,
                fontSize: 14,
                textTransform: 'none',
                px: 2,
                '&:hover': { color: '#0f172a', bgcolor: '#f8fafc' }
              }}>
              Log In
            </MuiButton>
            <MuiButton
              variant="contained"
              onClick={handleRegister}
              sx={{
                borderRadius: 1.5,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: 14,
                px: 2.5,
                backgroundColor: '#3b82f6',
                backgroundImage: 'none',
                boxShadow: 'none',
                transition: 'background-color 0.2s',
                '&:hover': {
                  backgroundColor: '#2563eb',
                  backgroundImage: 'none',
                  boxShadow: 'none',
                }
              }}>
              Register
            </MuiButton>
          </Stack>

          {/* Burger Menu Button (Mobile Only) */}
          <IconButton
            onClick={toggleDrawer(true)}
            aria-label="Open menu"
            sx={{
              display: { xs: 'flex', md: 'none' },
              color: '#0f172a',
              bgcolor: '#f8fafc',
              '&:hover': { bgcolor: '#eff6ff' }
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
              bgcolor: '#ffffff',
              backgroundImage: 'none',
              borderLeft: '1px solid #e2e8f0',
              p: 3
            }
          }
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 900 }}>Menu</Typography>
          <IconButton onClick={toggleDrawer(false)} aria-label="Close menu" sx={{ color: '#475569' }}>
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
                  borderRadius: 1.5,
                  bgcolor: activeSection === item.id ? '#eff6ff' : 'transparent',
                  color: activeSection === item.id ? '#3b82f6' : '#475569',
                  '&:hover': { bgcolor: '#f8fafc', color: '#0f172a' }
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
              href={APK_URL}
              target="_blank"
              sx={{
                borderRadius: 1.5,
                color: '#3b82f6',
                '&:hover': { bgcolor: '#eff6ff', color: '#2563eb' }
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
              borderRadius: 1.5,
              textTransform: 'none',
              borderColor: '#e2e8f0',
              color: '#0f172a',
              '&:hover': { borderColor: '#3b82f6', bgcolor: '#eff6ff' }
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
              borderRadius: 1.5,
              textTransform: 'none',
              backgroundColor: '#3b82f6',
              backgroundImage: 'none',
              boxShadow: 'none',
              fontWeight: 700,
              '&:hover': { backgroundColor: '#2563eb' }
            }}
          >
            Register
          </MuiButton>
        </Stack>
      </Drawer>
    </AppBar>
  );
};
