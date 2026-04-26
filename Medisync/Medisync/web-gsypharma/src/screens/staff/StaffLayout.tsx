import React, { useContext, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Typography, List, ListItem, ListItemButton, ListItemIcon,
  ListItemText, Divider, useTheme, IconButton, Tooltip, Drawer, AppBar, Toolbar, alpha, Stack,
  Button, Dialog, DialogActions, DialogContent, DialogTitle
} from '@mui/material';
import {
  LayoutDashboard, Calendar, Users, Activity, User, LogOut, Sun, Moon,
  ChevronLeft, ChevronRight, MessageSquare, Menu as MenuIcon
} from 'lucide-react';
import { ColorModeContext } from '../../ThemeContext';
import { MessagingFAB, MessagingProvider, useMessaging } from '../../modules/messaging';
import { CallOverlay } from '../../modules/messaging/CallOverlay';

const navItems = [
  { path: '/staff/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/staff/queue', label: 'Queue', icon: <Users size={20} /> },
  { path: '/staff/appointment', label: 'Appointments', icon: <Calendar size={20} /> },
  { path: '/staff/vitals', label: 'Vitals Entry', icon: <Activity size={20} /> },
  { path: '/staff/messages', label: 'Messages', icon: <MessageSquare size={20} /> },
  { path: '/staff/profile', label: 'My Profile', icon: <User size={20} /> },
];

const StaffLayoutInner: React.FC = () => {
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

  // Determine caller info for incoming calls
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

  // Desktop Sidebar State
  const [collapsed, setCollapsed] = useState(false);

  // Mobile Drawer State
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const sidebarWidth = collapsed ? 80 : 270;

  const sidebarContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        p: 2,
        bgcolor: isDarkMode ? 'rgba(15,23,52,0.6)' : 'rgba(255,255,255,0.6)',
      }}
    >
      {/* Header & Toggle (Desktop only) */}
      <Box sx={{
        display: { xs: 'none', lg: 'flex' },
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        mb: 3, pt: 1, height: 44
      }}>
        {!collapsed && (
          <><Box component="img" src="/gsypharma_logo.png" sx={{ width: 32, height: 32, objectFit: 'contain' }} /><Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1, letterSpacing: -0.3 }}>
              GSY Pharma
            </Typography>
            <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, fontSize: '0.55rem', letterSpacing: 1.5, textTransform: 'uppercase' }}>
              Staff Portal
            </Typography>
          </Box></>
        )}
        <IconButton
          onClick={() => setCollapsed(!collapsed)}
          size="small"
          sx={{
            color: 'text.secondary',
            bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
            border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
            '&:hover': { bgcolor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }
          }}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </IconButton>
      </Box>

      {/* Mobile Header (Drawer only) */}
      <Box sx={{ display: { xs: 'flex', lg: 'none' }, alignItems: 'center', gap: 2, mb: 4, px: 1 }}>
        <Box component="img" src="/gsypharma_logo.png" sx={{ width: 40, height: 40, objectFit: 'contain' }} />
        <Typography variant="h6" sx={{ fontWeight: 900, fontFamily: 'Outfit, sans-serif' }}>GSY Pharma</Typography>
      </Box>

      <Divider sx={{ mb: 2, borderColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)' }} />

      {/* Navigation */}
      <List component="nav" sx={{ flex: 1, px: 0 }}>
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={NavLink}
                to={item.path}
                onClick={mobileOpen ? handleDrawerToggle : undefined}
                sx={{
                  borderRadius: 2.5,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  px: collapsed ? 1.5 : 2,
                  py: 1.2,
                  minHeight: 46,
                  color: isActive ? 'primary.main' : 'text.secondary',
                  bgcolor: isActive ? (isDarkMode ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.08)') : 'transparent',
                  '&:hover': { bgcolor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }
                }}
              >
                <ListItemIcon sx={{ minWidth: collapsed ? 0 : 38, color: 'inherit', justifyContent: 'center' }}>
                  {item.icon}
                </ListItemIcon>
                {(!collapsed || mobileOpen) && (
                  <ListItemText
                    primary={<Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 500 }}>{item.label}</Typography>}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ my: 1.5, borderColor: isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)' }} />

      {/* Footer Actions */}
      <Stack spacing={1}>
        <ListItemButton
          onClick={toggleColorMode}
          sx={{ borderRadius: 2.5, px: 2, color: 'text.secondary' }}
        >
          <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </ListItemIcon>
          <ListItemText primary={isDarkMode ? 'Light Mode' : 'Dark Mode'} />
        </ListItemButton>

        <ListItemButton
          onClick={() => setShowLogoutConfirm(true)}
          sx={{ borderRadius: 2.5, px: 2, color: '#ef4444', '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.08)' } }}
        >
          <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
            <LogOut size={20} />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </Stack>
    </Box>
  );

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  return (
    <Box component="div" sx={{
      display: 'flex',
      height: '100vh',
      maxWidth: '100vw',
      overflow: 'hidden',
      boxSizing: 'border-box',
      bgcolor: isDarkMode ? '#030711' : '#eef2ff',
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
            Are you sure you want to log out? You will need to sign in again to access the staff portal.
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
      {/* ─── MOBILE APP BAR ────────────────────────────────────── */}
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
        <Toolbar disableGutters sx={{ justifyContent: 'space-between', px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box component="img" src="/gsypharma_logo.png" sx={{ width: 32, height: 32, objectFit: 'contain' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 900, color: 'text.primary', fontFamily: 'Outfit, sans-serif' }}>
              GSY Pharma
            </Typography>
          </Box>
          <IconButton onClick={handleDrawerToggle} edge="end" sx={{ color: 'text.primary' }}>
            <MenuIcon size={24} />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* ─── MOBILE DRAWER ────────────────────────────────────── */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 280,
            bgcolor: isDarkMode ? '#030711' : '#fff',
            backgroundImage: 'none',
            borderRight: 'none',
            boxShadow: '20px 0 50px rgba(0,0,0,0.3)'
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* ─── DESKTOP SIDEBAR ──────────────────────────────────── */}
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', lg: 'flex' },
          width: sidebarWidth,
          height: '100vh',
          zIndex: 1100,
          flexDirection: 'column',
          background: isDarkMode
            ? 'linear-gradient(180deg, rgba(15,23,52,0.95) 0%, rgba(8,14,36,0.98) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.55) 100%)',
          backdropFilter: 'blur(24px)',
          borderRight: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {sidebarContent}
      </Box>

      {/* ─── MAIN CONTENT ─────────────────────────────────────── */}
      <Box
        component="main"
        sx={{
          flex: 1,
          p: { xs: 1, lg: 1 },
          pt: { xs: 10, lg: 1 },
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          boxSizing: 'border-box',
          width: { xs: '100%', lg: `calc(100% - ${sidebarWidth}px)` },
          maxWidth: { xs: '100vw', lg: '100%' },
          overflowY: 'auto',
          overflowX: 'hidden'
        }}
      >
        <Box sx={{ flex: 1, width: '100%', position: 'relative', zIndex: 1, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Outlet />
        </Box>
        {/* Mobile-only FAB — desktop uses sidebar route */}
        <MessagingFAB userRole="STAFF" hideOnDesktop />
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

export const StaffLayout: React.FC = () => (
  <MessagingProvider userRole="STAFF">
    <StaffLayoutInner />
  </MessagingProvider>
);

export default StaffLayout;
