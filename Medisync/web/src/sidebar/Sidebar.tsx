import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, Typography, List, ListItem, ListItemButton, ListItemText, Button, IconButton, Tooltip, Collapse, Divider } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PaymentIcon from '@mui/icons-material/Payment';
import ChatIcon from '@mui/icons-material/Chat';
import QueueIcon from '@mui/icons-material/Queue';
import PersonIcon from '@mui/icons-material/Person';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const isActiveStartsWith = (prefix: string) => location.pathname.startsWith(prefix);

  const adminNavItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/admin/users', label: 'Users', icon: <PeopleIcon /> },
    { path: '/admin/schedule-management', label: 'Schedule Management', icon: <ScheduleIcon /> },
    { path: '/admin/appointments', label: 'Appointments', icon: <EventIcon /> },
    { path: '/admin/medical-records', label: 'Medical Records', icon: <AssignmentIcon /> },
    { path: '/admin/payments', label: 'Payments', icon: <PaymentIcon /> },
    { path: '/pos-admin/sales', label: 'POS Sales', icon: <PointOfSaleIcon /> },
  ];

  const inventoryNavItems = [
    { path: '/inventory/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/inventory/products', label: 'Products', icon: <AssignmentIcon /> },
    { path: '/inventory/stock-items', label: 'Stock Items', icon: <AssignmentIcon /> },
    { path: '/inventory/receive', label: 'Receive Stock', icon: <QueueIcon /> },
    { path: '/inventory/suppliers', label: 'Suppliers', icon: <PeopleIcon /> },
    { path: '/inventory/reports', label: 'Reports', icon: <AssignmentIcon /> },
  ];

  const posNavItems = [
    { path: '/pos-admin/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/pos-admin/sales', label: 'Sales', icon: <PointOfSaleIcon /> },
    { path: '/pos-admin/reports', label: 'Reports', icon: <AssignmentIcon /> },
  ];

  const doctorNavItems = [
    { path: '/doctor', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/doctor/chat', label: 'Patient Chat', icon: <ChatIcon /> },
    { path: '/doctor/queue', label: 'Patient Queue', icon: <QueueIcon /> },
    { path: '/doctor/profile', label: 'Profile', icon: <PersonIcon /> },
  ];

  let navItems = adminNavItems;
  if (user?.role === 'DOCTOR') navItems = doctorNavItems;
  if (user?.role === 'INVENTORY_ADMIN') navItems = inventoryNavItems;
  if (user?.role === 'POS_ADMIN') navItems = posNavItems;

  const [collapsed, setCollapsed] = React.useState(false);
  React.useEffect(() => {
    const width = collapsed ? '80px' : '280px';
    document.documentElement.style.setProperty('--sidebar-width', width);
    return () => {
      // optional cleanup does not reset to allow persistence across routes
    };
  }, [collapsed]);

  // Section open state for grouped navigation
  const [openMedisync, setOpenMedisync] = React.useState(true);
  const [openInventory, setOpenInventory] = React.useState(true);
  const [openPOS, setOpenPOS] = React.useState(true);

  // Auto-open relevant sections based on current route
  React.useEffect(() => {
    if (isActiveStartsWith('/admin')) setOpenMedisync(true);
    if (isActiveStartsWith('/inventory')) setOpenInventory(true);
    if (isActiveStartsWith('/pos')) setOpenPOS(true);
  }, [location.pathname]);

  return (
    <Box
      sx={{
        width: collapsed ? 80 : 280,
        transition: 'width 200ms ease',
        color: '#0f172a',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1200,
        display: 'flex',
        flexDirection: 'column',
        p: 1.5,
        borderRadius: 0,
        borderRight: '1px solid rgba(255,255,255,0.25)',
        bgcolor: 'rgba(255,255,255,0.35)',
        backdropFilter: 'blur(18px)',
        boxShadow: '0 12px 40px rgba(59,130,246,0.25)'
      }}
    >
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', px: 1, py: 1 }}>
        {!collapsed && (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              MediSync
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mt: 0.25 }}>
              {user?.role === 'DOCTOR' ? 'Doctor Panel' : user?.role === 'INVENTORY_ADMIN' ? 'Inventory Panel' : user?.role === 'POS_ADMIN' ? 'POS Panel' : 'Admin Panel'}
            </Typography>
          </Box>
        )}
        <Tooltip title={collapsed ? 'Expand' : 'Collapse'}>
          <IconButton onClick={() => setCollapsed(v => !v)} size="small" sx={{ color: '#0f172a' }}>
            <MenuIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Navigation */}
      <Box sx={{ flex: 1, overflow: 'auto', py: 1 }}>
        <List sx={{ px: 0.5 }}>
          {/* Admin (MediSync) Section - visible for ADMIN and INVENTORY_ADMIN */}
          {(user?.role === 'ADMIN' || user?.role === 'INVENTORY_ADMIN') && (
            <Box sx={{ mb: 1.5 }}>
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton onClick={() => setOpenMedisync(v => !v)} sx={{ borderRadius: 2, py: 1, px: 1.25 }}>
                  <Box sx={{ mr: collapsed ? 0 : 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                    <DashboardIcon />
                  </Box>
                  {!collapsed && (
                    <ListItemText primary="Medisync" primaryTypographyProps={{ fontWeight: 800 }} />
                  )}
                  {!collapsed && (openMedisync ? <ExpandLess /> : <ExpandMore />)}
                </ListItemButton>
              </ListItem>
              <Collapse in={openMedisync && !collapsed} timeout="auto" unmountOnExit>
                <List sx={{ pl: 0.5 }}>
                  {adminNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.75 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        sx={{
                          borderRadius: 2,
                          py: 1,
                          px: 1.25,
                          bgcolor: isActive(item.path) ? 'rgba(59,130,246,0.15)' : 'transparent',
                          color: isActive(item.path) ? '#0f172a' : '#475569',
                          '&:hover': {
                            bgcolor: 'rgba(59,130,246,0.1)',
                            boxShadow: '0 0 12px rgba(59,130,246,0.35)'
                          },
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                          {item.icon}
                        </Box>
                        <ListItemText 
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 700 : 600,
                            fontSize: '0.95rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* Inventory Section - visible for ADMIN and INVENTORY_ADMIN */}
          {(user?.role === 'ADMIN' || user?.role === 'INVENTORY_ADMIN') && (
            <Box sx={{ mb: 1.5 }}>
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton onClick={() => setOpenInventory(v => !v)} sx={{ borderRadius: 2, py: 1, px: 1.25 }}>
                  <Box sx={{ mr: collapsed ? 0 : 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                    <AssignmentIcon />
                  </Box>
                  {!collapsed && (
                    <ListItemText primary="Inventory" primaryTypographyProps={{ fontWeight: 800 }} />
                  )}
                  {!collapsed && (openInventory ? <ExpandLess /> : <ExpandMore />)}
                </ListItemButton>
              </ListItem>
              <Collapse in={openInventory && !collapsed} timeout="auto" unmountOnExit>
                <List sx={{ pl: 0.5 }}>
                  {inventoryNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.75 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        sx={{
                          borderRadius: 2,
                          py: 1,
                          px: 1.25,
                          bgcolor: isActive(item.path) ? 'rgba(59,130,246,0.15)' : 'transparent',
                          color: isActive(item.path) ? '#0f172a' : '#475569',
                          '&:hover': {
                            bgcolor: 'rgba(59,130,246,0.1)',
                            boxShadow: '0 0 12px rgba(59,130,246,0.35)'
                          },
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                          {item.icon}
                        </Box>
                        <ListItemText 
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 700 : 600,
                            fontSize: '0.95rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* POS Section - visible for ADMIN and POS_ADMIN (though POS route hides sidebar) */}
          {(user?.role === 'ADMIN' || user?.role === 'POS_ADMIN') && (
            <Box sx={{ mb: 1.5 }}>
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton onClick={() => setOpenPOS(v => !v)} sx={{ borderRadius: 2, py: 1, px: 1.25 }}>
                  <Box sx={{ mr: collapsed ? 0 : 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                    <PointOfSaleIcon />
                  </Box>
                  {!collapsed && (
                    <ListItemText primary="POS" primaryTypographyProps={{ fontWeight: 800 }} />
                  )}
                  {!collapsed && (openPOS ? <ExpandLess /> : <ExpandMore />)}
                </ListItemButton>
              </ListItem>
              <Collapse in={openPOS && !collapsed} timeout="auto" unmountOnExit>
                <List sx={{ pl: 0.5 }}>
                  {posNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.75 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        sx={{
                          borderRadius: 2,
                          py: 1,
                          px: 1.25,
                          bgcolor: isActive(item.path) ? 'rgba(59,130,246,0.15)' : 'transparent',
                          color: isActive(item.path) ? '#0f172a' : '#475569',
                          '&:hover': {
                            bgcolor: 'rgba(59,130,246,0.1)',
                            boxShadow: '0 0 12px rgba(59,130,246,0.35)'
                          },
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                          {item.icon}
                        </Box>
                        <ListItemText 
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 700 : 600,
                            fontSize: '0.95rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* Doctor role keeps flat items */}
          {user?.role === 'DOCTOR' && (
            <Box>
              {doctorNavItems.map((item) => (
                <ListItem key={item.path} disablePadding sx={{ mb: 1 }}>
                  <ListItemButton
                    component={Link}
                    to={item.path}
                    sx={{
                      borderRadius: 2,
                      py: 1.25,
                      px: 1.25,
                      bgcolor: isActive(item.path) ? 'rgba(59,130,246,0.15)' : 'transparent',
                      color: isActive(item.path) ? '#0f172a' : '#475569',
                      '&:hover': {
                        bgcolor: 'rgba(59,130,246,0.1)',
                        boxShadow: '0 0 12px rgba(59,130,246,0.35)'
                      },
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Box sx={{ mr: 2, display: 'flex', alignItems: 'center', color: '#3b82f6' }}>
                      {item.icon}
                    </Box>
                    {!collapsed && (
                      <ListItemText 
                        primary={item.label}
                        primaryTypographyProps={{
                          fontWeight: isActive(item.path) ? 700 : 600,
                          fontSize: '0.95rem',
                        }}
                      />
                    )}
                  </ListItemButton>
                </ListItem>
              ))}
            </Box>
          )}
        </List>
      </Box>

      {/* Footer */}
      <Box sx={{ px: 1, pb: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button variant="outlined" color="primary" size="small" sx={{ borderRadius: 2 }} onClick={() => { localStorage.clear(); window.location.assign('/login'); }}>
          Logout
        </Button>
        {!collapsed && (
          <Typography variant="body2" sx={{ color: '#64748b', textAlign: 'center' }}>
            © 2024 MediSync
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default Sidebar;
