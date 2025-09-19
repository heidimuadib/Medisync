import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, Typography, List, ListItem, ListItemButton, ListItemText, Divider, Button } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PaymentIcon from '@mui/icons-material/Payment';
import ChatIcon from '@mui/icons-material/Chat';
import QueueIcon from '@mui/icons-material/Queue';
import PersonIcon from '@mui/icons-material/Person';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const adminNavItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/admin/users', label: 'Users', icon: <PeopleIcon /> },
    { path: '/admin/appointments', label: 'Appointments', icon: <EventIcon /> },
    { path: '/admin/medical-records', label: 'Medical Records', icon: <AssignmentIcon /> },
    { path: '/admin/payments', label: 'Payments', icon: <PaymentIcon /> },
  ];

  const inventoryNavItems = [
    { path: '/inventory/dashboard', label: 'Inventory Dashboard', icon: <DashboardIcon /> },
    { path: '/inventory/products', label: 'Products', icon: <AssignmentIcon /> },
    { path: '/inventory/receive', label: 'Receive Stock', icon: <QueueIcon /> },
    { path: '/inventory/suppliers', label: 'Suppliers', icon: <PeopleIcon /> },
    { path: '/inventory/reports', label: 'Reports', icon: <AssignmentIcon /> },
  ];

  const posNavItems = [
    { path: '/pos', label: 'Point of Sale', icon: <PointOfSaleIcon /> },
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

  return (
    <Box
      sx={{
        width: 280,
        bgcolor: '#1e293b',
        color: 'white',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1200,
        boxShadow: 2,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <Box sx={{ p: 3, borderBottom: '1px solid #334155' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'white' }}>
          MediSync
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.5 }}>
          {user?.role === 'DOCTOR' ? 'Doctor Panel' : user?.role === 'INVENTORY_ADMIN' ? 'Inventory Panel' : user?.role === 'POS_ADMIN' ? 'POS Panel' : 'Admin Panel'}
        </Typography>
      </Box>

      {/* Navigation */}
      <Box sx={{ flex: 1, overflow: 'auto', py: 2 }}>
        <List sx={{ px: 2 }}>
          {navItems.map((item) => (
            <ListItem key={item.path} disablePadding sx={{ mb: 1 }}>
              <ListItemButton
                component={Link}
                to={item.path}
                sx={{
                  borderRadius: 2,
                  py: 1.5,
                  px: 2,
                  bgcolor: isActive(item.path) ? '#3b82f6' : 'transparent',
                  color: isActive(item.path) ? 'white' : '#94a3b8',
                  '&:hover': {
                    bgcolor: isActive(item.path) ? '#2563eb' : '#334155',
                    color: 'white',
                  },
                  transition: 'all 0.2s ease',
                }}
              >
                <Box sx={{ mr: 2, display: 'flex', alignItems: 'center' }}>
                  {item.icon}
                </Box>
                <ListItemText 
                  primary={item.label}
                  primaryTypographyProps={{
                    fontWeight: isActive(item.path) ? 600 : 500,
                    fontSize: '0.95rem',
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>

      {/* Footer */}
      <Box sx={{ p: 3, borderTop: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button variant="outlined" color="inherit" size="small" onClick={() => { localStorage.clear(); window.location.assign('/login'); }}>
          Logout
        </Button>
        <Typography variant="body2" sx={{ color: '#94a3b8', textAlign: 'center' }}>
          © 2024 MediSync
        </Typography>
      </Box>
    </Box>
  );
};

export default Sidebar;
