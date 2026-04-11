import React, { useContext, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Box, Typography, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, useTheme, IconButton, Tooltip } from '@mui/material';
import { LayoutDashboard, Calendar, Users, Activity, User, LogOut, Sun, Moon, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { ColorModeContext } from '../../../ThemeContext';

const navItems = [
  { path: '/patient/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/patient/queue', label: 'Queue Status', icon: <Users size={20} /> },
  { path: '/patient/appointments', label: 'Appointments', icon: <Calendar size={20} /> },
  { path: '/patient/vitals', label: 'My Vitals', icon: <Activity size={20} /> },
  { path: '/patient/profile', label: 'My Profile', icon: <User size={20} /> },
];

export const PatientLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const { toggleColorMode } = useContext(ColorModeContext);
  const isDarkMode = theme.palette.mode === 'dark';
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const sidebarWidth = collapsed ? 80 : 270;

  return (
    <Box component="div" sx={{
      display: 'flex',
      minHeight: '100vh',
      bgcolor: isDarkMode ? '#030711' : '#eef2ff',
      backgroundImage: isDarkMode
        ? 'radial-gradient(ellipse at 15% 50%, rgba(59,130,246,0.08) 0%, transparent 50%), radial-gradient(ellipse at 85% 20%, rgba(139,92,246,0.06) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(6,182,212,0.04) 0%, transparent 50%)'
        : 'radial-gradient(ellipse at 10% 30%, rgba(59,130,246,0.15) 0%, transparent 45%), radial-gradient(ellipse at 90% 15%, rgba(139,92,246,0.12) 0%, transparent 45%), radial-gradient(ellipse at 50% 85%, rgba(6,182,212,0.1) 0%, transparent 45%), radial-gradient(ellipse at 70% 50%, rgba(244,114,182,0.06) 0%, transparent 40%)',
    }}>
      {/* ─── SIDEBAR ──────────────────────────────────────────── */}
      <Box
        component="aside"
        sx={{
          width: { xs: '100%', md: sidebarWidth },
          position: { xs: 'fixed', md: 'sticky' },
          top: 0,
          height: { xs: 'auto', md: '100vh' },
          zIndex: 1100,
          display: 'flex',
          flexDirection: 'column',
          background: isDarkMode
            ? 'linear-gradient(180deg, rgba(15,23,52,0.95) 0%, rgba(8,14,36,0.98) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.55) 100%)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          borderRight: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.6)'}`,
          boxShadow: isDarkMode ? 'none' : '4px 0 32px rgba(148,163,184,0.1), inset -1px 0 0 rgba(255,255,255,0.5)',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          p: 2,
          overflowX: 'hidden',
          overflowY: 'auto',
          '&::-webkit-scrollbar': { width: 0 },
        }}
      >
        {/* Header & Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', mb: 3, pt: 1, height: 44 }}>
          {!collapsed && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{
                width: 32, height: 32, borderRadius: 1.5,
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(59,130,246,0.35)',
              }}>
                <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: '0.75rem' }}>M</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1, letterSpacing: -0.3 }}>
                  MediSync
                </Typography>
                <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, fontSize: '0.55rem', letterSpacing: 1.5, textTransform: 'uppercase' }}>
                  Patient Portal
                </Typography>
              </Box>
            </Box>
          )}
          <IconButton
            onClick={() => setCollapsed(!collapsed)}
            size="small"
            sx={{
              color: 'text.secondary',
              bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
              border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                boxShadow: '0 0 12px rgba(59,130,246,0.15)',
              }
            }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </IconButton>
        </Box>

        <Divider sx={{ mb: 2, borderColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)' }} />

        {/* Navigation */}
        <List component="nav" sx={{ flex: 1, px: 0 }}>
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <Tooltip title={collapsed ? item.label : ""} placement="right" arrow>
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    sx={{
                      borderRadius: 2.5,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      px: collapsed ? 1.5 : 2,
                      py: 1.2,
                      minHeight: 46,
                      color: 'text.secondary',
                      position: 'relative',
                      transition: 'all 0.25s ease',
                      '&.active': {
                        bgcolor: isDarkMode ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.08)',
                        color: 'primary.main',
                        boxShadow: isDarkMode ? '0 0 20px rgba(59,130,246,0.12), inset 0 0 0 1px rgba(59,130,246,0.15)' : 'none',
                        '& .MuiListItemIcon-root': { color: 'primary.main' }
                      },
                      '&:hover': {
                        bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                        color: 'text.primary',
                        transform: 'translateX(2px)',
                      }
                    }}
                  >
                    {isActive && (
                      <Box sx={{
                        position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3,
                        borderRadius: '0 4px 4px 0',
                        bgcolor: 'primary.main',
                        boxShadow: '0 0 8px rgba(59,130,246,0.5)',
                      }} />
                    )}
                    <ListItemIcon sx={{ minWidth: collapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
                      {item.icon}
                    </ListItemIcon>
                    {!collapsed && (
                      <ListItemText
                        primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 500 }}>{item.label}</Typography>}
                      />
                    )}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
            );
          })}
        </List>

        <Divider sx={{ my: 1.5, borderColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)' }} />

        {/* Theme Toggle */}
        <Tooltip title={collapsed ? (isDarkMode ? "Light Mode" : "Dark Mode") : ""} placement="right" arrow>
          <ListItemButton
            onClick={toggleColorMode}
            sx={{
              borderRadius: 2.5,
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1.5 : 2,
              py: 1.2,
              color: 'text.secondary',
              mb: 0.5,
              transition: 'all 0.25s ease',
              '&:hover': {
                bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                color: 'text.primary',
              }
            }}
          >
            <ListItemIcon sx={{ minWidth: collapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: 500 }}>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</Typography>}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {/* Logout */}
        <Tooltip title={collapsed ? "Logout" : ""} placement="right" arrow>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2.5,
              justifyContent: collapsed ? 'center' : 'flex-start',
              px: collapsed ? 1.5 : 2,
              py: 1.2,
              color: '#ef4444',
              transition: 'all 0.25s ease',
              '&:hover': {
                bgcolor: 'rgba(239, 68, 68, 0.08)',
                boxShadow: '0 0 12px rgba(239,68,68,0.1)',
              }
            }}
          >
            <ListItemIcon sx={{ minWidth: collapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
              <LogOut size={20} />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: 500 }}>Logout</Typography>}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {/* Footer */}
        {!collapsed && (
          <Box sx={{ mt: 2, px: 2, pb: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem', opacity: 0.5 }}>
              GSY Pharma © 2026
            </Typography>
          </Box>
        )}
      </Box>

      {/* ─── MAIN CONTENT ─────────────────────────────────────── */}
      <Box
        component="main"
        sx={{
          flex: 1,
          p: { xs: 2, md: 4 },
          pt: { xs: 12, md: 4 },
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative',
        }}
      >
        {/* Ambient background glow behind content */}
        {isDarkMode ? (
          <Box sx={{
            position: 'absolute', top: '10%', left: '30%', width: 400, height: 400,
            background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)',
            pointerEvents: 'none', filter: 'blur(60px)', zIndex: 0,
          }} />
        ) : (
          <>
            <Box sx={{
              position: 'absolute', top: '0%', right: '5%', width: 600, height: 600,
              background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 60%)',
              pointerEvents: 'none', filter: 'blur(80px)', zIndex: 0,
            }} />
            <Box sx={{
              position: 'absolute', bottom: '10%', left: '5%', width: 500, height: 500,
              background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 60%)',
              pointerEvents: 'none', filter: 'blur(80px)', zIndex: 0,
            }} />
            <Box sx={{
              position: 'absolute', top: '40%', left: '40%', width: 400, height: 400,
              background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 60%)',
              pointerEvents: 'none', filter: 'blur(80px)', zIndex: 0,
            }} />
          </>
        )}
        <Box sx={{ flex: 1, width: '100%', position: 'relative', zIndex: 1 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};
