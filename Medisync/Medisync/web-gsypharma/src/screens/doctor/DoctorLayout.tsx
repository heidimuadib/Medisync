import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Box, Typography, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, useTheme, IconButton, Tooltip, Drawer, AppBar, Toolbar, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { LayoutDashboard, Users, User, LogOut, ChevronLeft, ChevronRight, Calendar, FileText, MessageSquare, Menu as MenuIcon } from 'lucide-react';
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
        background: '#ffffff',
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
                color: '#475569',
                bgcolor: '#f8fafc',
                border: '1px solid #e2e8f0',
                transition: 'background-color 0.2s ease',
                '&:hover': {
                  bgcolor: '#eff6ff',
                }
              }}>
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </IconButton>
          )}
        </Box>

        <Divider sx={{ mb: 2, borderColor: '#e2e8f0' }} />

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
                      borderRadius: 1.5,
                      justifyContent: isCollapsed ? 'center' : 'flex-start',
                      px: isCollapsed ? 1.5 : 2,
                      py: 1.2,
                      minHeight: 46,
                      color: 'text.secondary',
                      position: 'relative',
                      transition: 'background-color 0.2s ease, color 0.2s ease',
                      '&.active': {
                        bgcolor: '#eff6ff',
                        color: '#3b82f6',
                        '& .MuiListItemIcon-root': { color: '#3b82f6' }
                      },
                      '&:hover': {
                        bgcolor: '#f8fafc',
                        color: '#0f172a',
                      }
                    }}>
                    {isActive && (
                      <Box sx={{
                        position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3,
                        borderRadius: '0 4px 4px 0',
                        bgcolor: '#3b82f6',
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

        <Divider sx={{ my: 1.5, borderColor: '#e2e8f0' }} />

        {/* Logout */}
        <Tooltip title={isCollapsed ? "Logout" : ""} placement="right" arrow disableHoverListener={!isCollapsed}>
          <ListItemButton
            onClick={() => setShowLogoutConfirm(true)}
            sx={{
              borderRadius: 1.5,
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              px: isCollapsed ? 1.5 : 2,
              py: 1.2,
              color: '#ef4444',
              transition: 'background-color 0.2s ease, color 0.2s ease',
              '&:hover': {
                bgcolor: '#fef2f2',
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
      bgcolor: '#f8fafc',
    }}>

      {/* Logout Confirmation Dialog */}
      <Dialog
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 1.5, p: 1 } } }}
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
            sx={{ fontWeight: 700, borderRadius: 1.5 }}
          >
            Stay Logged In
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleLogout}
            sx={{ fontWeight: 800, borderRadius: 1.5, px: 3 }}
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
          bgcolor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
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
              color: '#0f172a',
              bgcolor: '#f8fafc',
              borderRadius: 1.5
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
            bgcolor: '#ffffff',
            boxShadow: 'none'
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
          borderRight: '1px solid #e2e8f0',
          boxShadow: 'none',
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



