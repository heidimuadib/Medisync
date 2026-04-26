import React, { useContext, useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Box, Typography, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, useTheme, IconButton, Tooltip, Drawer, AppBar, Toolbar, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { LayoutDashboard, Users, User, LogOut, Sun, Moon, ChevronLeft, ChevronRight, Stethoscope, Calendar, FileText, MessageSquare, Menu as MenuIcon } from 'lucide-react';
import { ColorModeContext } from '../../ThemeContext';
import { MessagingFAB, MessagingProvider, useMessaging } from '../../modules/messaging';
import { CallOverlay } from '../../modules/messaging/CallOverlay';

const navItems = [
  { path: '/doctor/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/doctor/queue', label: 'Queue', icon: <Users size={20} /> },
  { path: '/doctor/appointments', label: 'Appointments', icon: <Calendar size={20} /> },
  { path: '/doctor/records', label: 'Medical Records', icon: <FileText size={20} /> },
  { path: '/doctor/messages', label: 'Messages', icon: <MessageSquare size={20} /> },
  { path: '/doctor/profile', label: 'My Profile', icon: <User size={20} /> },
];

const DoctorLayoutInner: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const { toggleColorMode } = useContext(ColorModeContext);
  const isDarkMode = theme.palette.mode === 'dark';

  const {
    isCalling,
    isRinging,
    callType,
    localStream,
    remoteStream,
    activeConversation,
    answerCall,
    endCall,
    toggleMute,
    toggleVideo,
    incomingOffer,
    conversations
  } = useMessaging();

  const callPartner = React.useMemo(() => {
    if (isRinging && incomingOffer?.from) {
      const convo = conversations.find(c => String(c.id) === String(incomingOffer.from));
      if (convo) return convo;
      // Fallback to data provided in the call signal (Mobile -> Web)
      return {
        name: incomingOffer.fromName || 'Unknown',
        profile_picture_url: incomingOffer.fromAvatar
      };
    }
    return activeConversation;
  }, [isRinging, incomingOffer, activeConversation, conversations]);


  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const sidebarWidth = collapsed ? 80 : 270;
  const mobileDrawerWidth = 280;

  const renderSidebarContent = (isMobile: boolean = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <Box sx={{
        display: 'flex', flexDirection: 'column', height: '100%',
        background: isDarkMode
          ? 'linear-gradient(180deg, rgba(15,23,52,0.95) 0%, rgba(8,14,36,0.98) 100%)'
          : 'linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.55) 100%)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        overflowX: 'hidden', overflowY: 'auto',
        '&::-webkit-scrollbar': { width: 0 },
        p: 2,
      }}>
        {/* Header & Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between', mb: 3, pt: 1, height: 44 }}>
          {(!isCollapsed) && (
            <><Box component="img" src="/gsypharma_logo.png" sx={{ width: 32, height: 32, objectFit: 'contain' }} /><Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1, letterSpacing: -0.3 }}>
                GSY Pharma
              </Typography>
              <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, fontSize: '0.55rem', letterSpacing: 1.5, textTransform: 'uppercase' }}>
                Doctor Portal
              </Typography>
            </Box></>
          )}
          {!isMobile && (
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
              }}>
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </IconButton>
          )}
        </Box>

        <Divider sx={{ mb: 2, borderColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)' }} />

        {/* Navigation */}
        <List component="nav" sx={{ flex: 1, px: 0 }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <Tooltip title={isCollapsed ? item.label : ""} placement="right" arrow disableHoverListener={!isCollapsed}>
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    sx={{
                      borderRadius: 2.5,
                      justifyContent: isCollapsed ? 'center' : 'flex-start',
                      px: isCollapsed ? 1.5 : 2,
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
                    }}>
                    {isActive && (
                      <Box sx={{
                        position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3,
                        borderRadius: '0 4px 4px 0',
                        bgcolor: 'primary.main',
                        boxShadow: '0 0 8px rgba(59,130,246,0.5)',
                      }} />
                    )}
                    <ListItemIcon sx={{ minWidth: isCollapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
                      {item.icon}
                    </ListItemIcon>
                    {(!isCollapsed) && (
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
        <Tooltip title={isCollapsed ? (isDarkMode ? "Light Mode" : "Dark Mode") : ""} placement="right" arrow disableHoverListener={!isCollapsed}>
          <ListItemButton
            onClick={toggleColorMode}
            sx={{
              borderRadius: 2.5,
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              px: isCollapsed ? 1.5 : 2,
              py: 1.2,
              color: 'text.secondary',
              mb: 0.5,
              transition: 'all 0.25s ease',
              '&:hover': {
                bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                color: 'text.primary',
              }
            }}>
            <ListItemIcon sx={{ minWidth: isCollapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </ListItemIcon>
            {(!isCollapsed) && (
              <ListItemText
                primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: 500 }}>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</Typography>}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {/* Logout */}
        <Tooltip title={isCollapsed ? "Logout" : ""} placement="right" arrow disableHoverListener={!isCollapsed}>
          <ListItemButton
            onClick={() => setShowLogoutConfirm(true)}
            sx={{
              borderRadius: 2.5,
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              px: isCollapsed ? 1.5 : 2,
              py: 1.2,
              color: '#ef4444',
              transition: 'all 0.25s ease',
              '&:hover': {
                bgcolor: 'rgba(239, 68, 68, 0.08)',
                boxShadow: '0 0 12px rgba(239,68,68,0.1)',
              }
            }}>
            <ListItemIcon sx={{ minWidth: isCollapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
              <LogOut size={20} />
            </ListItemIcon>
            {(!isCollapsed) && (
              <ListItemText
                primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: 500 }}>Logout</Typography>}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {/* Footer */}
        {(!isCollapsed) && (
          <Box sx={{ mt: 2, px: 2, pb: 1, textAlign: isMobile ? 'center' : 'left' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.6rem', opacity: 0.5 }}>
              GSY Pharma © 2026
            </Typography>
          </Box>
        )}
      </Box>
    );
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  return (
    <Box component="div" sx={{
      display: 'flex',
      height: '100vh',
      maxWidth: '100vw',
      overflow: 'hidden',
      boxSizing: 'border-box',
      bgcolor: isDarkMode ? '#030711' : '#eef2ff',
      backgroundImage: isDarkMode
        ? 'radial-gradient(ellipse at 15% 50%, rgba(59,130,246,0.08) 0%, transparent 50%), radial-gradient(ellipse at 85% 20%, rgba(139,92,246,0.12) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(6,182,212,0.04) 0%, transparent 50%)'
        : 'radial-gradient(ellipse at 10% 30%, rgba(59,130,246,0.15) 0%, transparent 45%), radial-gradient(ellipse at 90% 15%, rgba(139,92,246,0.12) 0%, transparent 45%), radial-gradient(ellipse at 50% 85%, rgba(6,182,212,0.1) 0%, transparent 45%), radial-gradient(ellipse at 70% 50%, rgba(244,114,182,0.06) 0%, transparent 40%)',
    }}>

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <LogOut size={20} color={theme.palette.error.main} /> Sign Out
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Are you sure you want to log out? You will need to sign in again to access the doctor portal.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button
            onClick={() => setShowLogoutConfirm(false)}
            sx={{ fontWeight: 700, borderRadius: 2 }}
          >
            Stay Logged In
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleLogout}
            sx={{ fontWeight: 800, borderRadius: 2, px: 3 }}
          >
            Sign Out
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── MOBILE APP BAR ──────────────────────────────────────── */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          display: { xs: 'flex', lg: 'none' },
          top: 0,
          left: 0,
          width: '100vw',
          bgcolor: isDarkMode ? 'rgba(3, 7, 17, 0.95)' : 'rgba(238, 242, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          borderBottom: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
          zIndex: 1300,
        }}
      >
        <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: '64px !important', px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box component="img" src="/gsypharma_logo.png" sx={{ width: 28, height: 28, objectFit: 'contain' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
              GSY Pharma
            </Typography>
          </Box>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="end"
            onClick={handleDrawerToggle}
            sx={{
              color: 'text.primary',
              bgcolor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
              borderRadius: 2
            }}
          >
            <MenuIcon size={24} />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* ─── MOBILE DRAWER ───────────────────────────────────────── */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }} // Better open performance on mobile.
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: mobileDrawerWidth,
            borderRight: 'none',
            bgcolor: 'transparent',
            boxShadow: '20px 0 40px rgba(0,0,0,0.2)'
          },
        }}
      >
        {renderSidebarContent(true)}
      </Drawer>

      {/* ─── DESKTOP SIDEBAR ───────────────────────────────────── */}
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', lg: 'block' },
          width: sidebarWidth,
          flexShrink: 0,
          height: '100vh',
          zIndex: 1100,
          borderRight: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.6)'}`,
          boxShadow: isDarkMode ? 'none' : '4px 0 32px rgba(148,163,184,0.1), inset -1px 0 0 rgba(255,255,255,0.5)',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
        {renderSidebarContent(false)}
      </Box>

      {/* ─── MAIN CONTENT ─────────────────────────────────────── */}
      <Box
        component="main"
        sx={{
          flex: 1,
          p: { xs: 2, sm: 3, md: 4 },
          pt: { xs: 12, lg: 4 }, // Ensure mobile and tablet content is pushed far down enough to not overlap with AppBar
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          boxSizing: 'border-box',
          width: { xs: '100%', lg: `calc(100% - ${sidebarWidth}px)` },
          maxWidth: { xs: '100vw', lg: '100%' },
          overflowY: 'auto',
          overflowX: 'hidden'
        }}>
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
        <Box sx={{ flex: 1, maxWidth: '1440px', mx: 'auto', width: '100%', position: 'relative', zIndex: 1, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Outlet />
        </Box>
        {/* Mobile-only FAB — desktop uses sidebar route */}
        <MessagingFAB userRole="DOCTOR" hideOnDesktop />
      </Box>

      {/* Global Call Overlay */}
      <CallOverlay
        isCalling={isCalling}
        isRinging={isRinging}
        callType={callType}
        localStream={localStream}
        remoteStream={remoteStream}
        partnerName={callPartner?.name || 'Unknown'}
        partnerAvatar={callPartner?.profile_picture_url}
        onAnswer={answerCall}
        onReject={endCall}
        onEndCall={endCall}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
      />
    </Box>
  );
};

export const DoctorLayout: React.FC = () => (
  <MessagingProvider userRole="DOCTOR">
    <DoctorLayoutInner />
  </MessagingProvider>
);

export default DoctorLayout;



