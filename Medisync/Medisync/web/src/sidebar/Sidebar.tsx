import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, Typography, List, ListItem, ListItemButton, ListItemText, Button, IconButton, Tooltip, Collapse, Divider, Avatar } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AssignmentIcon from '@mui/icons-material/Assignment';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ChatIcon from '@mui/icons-material/Chat';
import QueueIcon from '@mui/icons-material/Queue';
import PersonIcon from '@mui/icons-material/Person';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import LogoutIcon from '@mui/icons-material/Logout';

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
    { path: '/admin/queueing', label: 'Queueing', icon: <QueueIcon /> },
    { path: '/admin/medical-records', label: 'Medical Records', icon: <AssignmentIcon /> },
    { path: '/admin/vitals', label: 'Vitals', icon: <FavoriteIcon /> },
    { path: '/admin/reports', label: 'Reports', icon: <AssessmentIcon /> },
  ];

  const inventoryNavItems = [
    { path: '/inventory/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/inventory/products', label: 'Products', icon: <AssignmentIcon /> },
    { path: '/inventory/suppliers', label: 'Suppliers', icon: <PeopleIcon /> },
    { path: '/inventory/receive', label: 'Receive Stocks', icon: <QueueIcon /> },
    { path: '/inventory/stock-items', label: 'Stock Items', icon: <AssignmentIcon /> },
    { path: '/inventory/reports', label: 'Reports', icon: <AssessmentIcon /> },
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
  const [openGsyPharma, setOpenGsyPharma] = React.useState(true);
  const [openInventory, setOpenInventory] = React.useState(true);
  const [openPOS, setOpenPOS] = React.useState(true);

  // Auto-open relevant sections based on current route
  React.useEffect(() => {
    if (isActiveStartsWith('/admin')) setOpenGsyPharma(true);
    if (isActiveStartsWith('/inventory')) setOpenInventory(true);
    if (isActiveStartsWith('/pos')) setOpenPOS(true);
  }, [location.pathname]);

  const sidebarBg = '#ffffff';
  const sidebarBorder = '1px solid rgba(0, 0, 0, 0.08)';
  const activeItemBg = 'linear-gradient(90deg, rgba(59, 130, 246, 0.15), rgba(59, 130, 246, 0.05))';
  const activeItemColor = '#2563eb';
  const hoverItemBg = 'rgba(241, 245, 249, 0.8)';
  const textColor = '#475569';
  const activeBorderLeft = '4px solid #2563eb';

  return (
    <Box
      sx={{
        width: collapsed ? 80 : 280,
        transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
        color: textColor,
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1200,
        display: 'flex',
        flexDirection: 'column',
        background: sidebarBg,
        borderRight: sidebarBorder,
        boxShadow: '4px 0 24px rgba(0, 0, 0, 0.02)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          px: collapsed ? 0 : 3,
          py: 3,
          mb: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px rgba(37, 99, 235, 0.2)',
              flexShrink: 0,
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 17L12 22L22 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 12L12 17L22 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Box>

          {!collapsed && (
            <Typography
              variant="h6"
              sx={{
                fontWeight: 800,
                background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.02em',
                fontSize: '1.25rem',
              }}
            >
              GSY Pharma
            </Typography>
          )}
        </Box>

        {!collapsed && (
          <IconButton
            onClick={() => setCollapsed(!collapsed)}
            size="small"
            sx={{
              color: '#94a3b8',
              '&:hover': { color: '#3b82f6', bgcolor: 'rgba(59, 130, 246, 0.1)' }
            }}
          >
            <MenuIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      {collapsed && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <IconButton
            onClick={() => setCollapsed(!collapsed)}
            size="small"
            sx={{
              color: '#94a3b8',
              '&:hover': { color: '#3b82f6', bgcolor: 'rgba(59, 130, 246, 0.1)' }
            }}
          >
            <MenuIcon />
          </IconButton>
        </Box>
      )}

      {/* Navigation */}
      <Box sx={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        px: 2,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        <List disablePadding>
          {/* Admin (GSY Pharma) Section */}
          {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
            <Box sx={{ mb: 2 }}>
              {!collapsed && (
                <Typography
                  variant="caption"
                  sx={{
                    pl: 2,
                    mb: 1,
                    display: 'block',
                    color: '#94a3b8',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    fontSize: '0.7rem'
                  }}
                >
                  Main Menu
                </Typography>
              )}
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => setOpenGsyPharma(v => !v)}
                  sx={{
                    borderRadius: '12px',
                    py: 1.5,
                    px: 2,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: '#64748b',
                    '&:hover': {
                      bgcolor: hoverItemBg,
                      color: '#334155',
                    }
                  }}
                >
                  <Box sx={{
                    minWidth: collapsed ? 0 : 32,
                    display: 'flex',
                    justifyContent: 'center',
                    color: 'inherit'
                  }}>
                    <DashboardIcon sx={{ fontSize: 22 }} />
                  </Box>
                  {!collapsed && (
                    <>
                      <ListItemText
                        primary="GSY Pharma"
                        primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                      />
                      {openGsyPharma ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                    </>
                  )}
                </ListItemButton>
              </ListItem>

              <Collapse in={openGsyPharma && !collapsed} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  {adminNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        selected={isActive(item.path)}
                        sx={{
                          borderRadius: '12px',
                          py: 1.2,
                          pl: 6,
                          pr: 2,
                          color: isActive(item.path) ? activeItemColor : '#64748b',
                          bgcolor: isActive(item.path) ? activeItemBg : 'transparent',
                          position: 'relative',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            bgcolor: isActive(item.path) ? activeItemBg : hoverItemBg,
                            color: isActive(item.path) ? activeItemColor : '#334155',
                            transform: 'translateX(4px)',
                          },
                          '&.Mui-selected': {
                            bgcolor: activeItemBg,
                            color: activeItemColor,
                            '&:hover': {
                              bgcolor: activeItemBg,
                            }
                          },
                          '&::before': isActive(item.path) ? {
                            content: '""',
                            position: 'absolute',
                            left: 0,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            height: '20px',
                            width: '3px',
                            backgroundColor: activeItemColor,
                            borderTopRightRadius: '4px',
                            borderBottomRightRadius: '4px',
                          } : {}
                        }}
                      >
                        <Box sx={{
                          minWidth: 28,
                          display: 'flex',
                          alignItems: 'center',
                          color: 'inherit'
                        }}>
                          {React.cloneElement(item.icon as React.ReactElement, { sx: { fontSize: 20 } })}
                        </Box>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 600 : 500,
                            fontSize: '0.875rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* Inventory Section */}
          {(user?.role === 'INVENTORY_ADMIN' || user?.role === 'SUPERADMIN') && (
            <Box sx={{ mb: 2 }}>
              {!collapsed && (
                <Typography
                  variant="caption"
                  sx={{
                    pl: 2,
                    mb: 1,
                    mt: 2,
                    display: 'block',
                    color: '#94a3b8',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    fontSize: '0.7rem'
                  }}
                >
                  Inventory
                </Typography>
              )}
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => setOpenInventory(v => !v)}
                  sx={{
                    borderRadius: '12px',
                    py: 1.5,
                    px: 2,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: '#64748b',
                    '&:hover': {
                      bgcolor: hoverItemBg,
                      color: '#334155',
                    }
                  }}
                >
                  <Box sx={{
                    minWidth: collapsed ? 0 : 32,
                    display: 'flex',
                    justifyContent: 'center',
                    color: 'inherit'
                  }}>
                    <AssignmentIcon sx={{ fontSize: 22 }} />
                  </Box>
                  {!collapsed && (
                    <>
                      <ListItemText
                        primary="Inventory"
                        primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                      />
                      {openInventory ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                    </>
                  )}
                </ListItemButton>
              </ListItem>
              <Collapse in={openInventory && !collapsed} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  {inventoryNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        selected={isActive(item.path)}
                        sx={{
                          borderRadius: '12px',
                          py: 1.2,
                          pl: 6,
                          pr: 2,
                          color: isActive(item.path) ? activeItemColor : '#64748b',
                          bgcolor: isActive(item.path) ? activeItemBg : 'transparent',
                          position: 'relative',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            bgcolor: isActive(item.path) ? activeItemBg : hoverItemBg,
                            color: isActive(item.path) ? activeItemColor : '#334155',
                            transform: 'translateX(4px)',
                          },
                          '&.Mui-selected': {
                            bgcolor: activeItemBg,
                            color: activeItemColor,
                            '&:hover': {
                              bgcolor: activeItemBg,
                            }
                          },
                          '&::before': isActive(item.path) ? {
                            content: '""',
                            position: 'absolute',
                            left: 0,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            height: '20px',
                            width: '3px',
                            backgroundColor: activeItemColor,
                            borderTopRightRadius: '4px',
                            borderBottomRightRadius: '4px',
                          } : {}
                        }}
                      >
                        <Box sx={{
                          minWidth: 28,
                          display: 'flex',
                          alignItems: 'center',
                          color: 'inherit'
                        }}>
                          {React.cloneElement(item.icon as React.ReactElement, { sx: { fontSize: 20 } })}
                        </Box>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 600 : 500,
                            fontSize: '0.875rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* POS Section */}
          {(user?.role === 'POS_ADMIN' || user?.role === 'SUPERADMIN') && (
            <Box sx={{ mb: 2 }}>
              {!collapsed && (
                <Typography
                  variant="caption"
                  sx={{
                    pl: 2,
                    mb: 1,
                    mt: 2,
                    display: 'block',
                    color: '#94a3b8',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    fontSize: '0.7rem'
                  }}
                >
                  Point of Sale
                </Typography>
              )}
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => setOpenPOS(v => !v)}
                  sx={{
                    borderRadius: '12px',
                    py: 1.5,
                    px: 2,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: '#64748b',
                    '&:hover': {
                      bgcolor: hoverItemBg,
                      color: '#334155',
                    }
                  }}
                >
                  <Box sx={{
                    minWidth: collapsed ? 0 : 32,
                    display: 'flex',
                    justifyContent: 'center',
                    color: 'inherit'
                  }}>
                    <PointOfSaleIcon sx={{ fontSize: 22 }} />
                  </Box>
                  {!collapsed && (
                    <>
                      <ListItemText
                        primary="POS"
                        primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                      />
                      {openPOS ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                    </>
                  )}
                </ListItemButton>
              </ListItem>
              <Collapse in={openPOS && !collapsed} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  {posNavItems.map((item) => (
                    <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                      <ListItemButton
                        component={Link}
                        to={item.path}
                        selected={isActive(item.path)}
                        sx={{
                          borderRadius: '12px',
                          py: 1.2,
                          pl: 6,
                          pr: 2,
                          color: isActive(item.path) ? activeItemColor : '#64748b',
                          bgcolor: isActive(item.path) ? activeItemBg : 'transparent',
                          position: 'relative',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            bgcolor: isActive(item.path) ? activeItemBg : hoverItemBg,
                            color: isActive(item.path) ? activeItemColor : '#334155',
                            transform: 'translateX(4px)',
                          },
                          '&.Mui-selected': {
                            bgcolor: activeItemBg,
                            color: activeItemColor,
                            '&:hover': {
                              bgcolor: activeItemBg,
                            }
                          },
                          '&::before': isActive(item.path) ? {
                            content: '""',
                            position: 'absolute',
                            left: 0,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            height: '20px',
                            width: '3px',
                            backgroundColor: activeItemColor,
                            borderTopRightRadius: '4px',
                            borderBottomRightRadius: '4px',
                          } : {}
                        }}
                      >
                        <Box sx={{
                          minWidth: 28,
                          display: 'flex',
                          alignItems: 'center',
                          color: 'inherit'
                        }}>
                          {React.cloneElement(item.icon as React.ReactElement, { sx: { fontSize: 20 } })}
                        </Box>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontWeight: isActive(item.path) ? 600 : 500,
                            fontSize: '0.875rem',
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </Collapse>
            </Box>
          )}

          {/* Doctor role */}
          {user?.role === 'DOCTOR' && (
            <Box>
              {!collapsed && (
                <Typography
                  variant="caption"
                  sx={{
                    pl: 2,
                    mb: 1,
                    display: 'block',
                    color: '#94a3b8',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    fontSize: '0.7rem'
                  }}
                >
                  Doctor Portal
                </Typography>
              )}
              {doctorNavItems.map((item) => (
                <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    component={Link}
                    to={item.path}
                    selected={isActive(item.path)}
                    sx={{
                      borderRadius: '12px',
                      py: 1.5,
                      px: 2,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      color: isActive(item.path) ? activeItemColor : '#64748b',
                      bgcolor: isActive(item.path) ? activeItemBg : 'transparent',
                      position: 'relative',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: isActive(item.path) ? activeItemBg : hoverItemBg,
                        color: isActive(item.path) ? activeItemColor : '#334155',
                        transform: 'translateX(4px)',
                      },
                      '&.Mui-selected': {
                        bgcolor: activeItemBg,
                        color: activeItemColor,
                        '&:hover': {
                          bgcolor: activeItemBg,
                        }
                      },
                      '&::before': isActive(item.path) ? {
                        content: '""',
                        position: 'absolute',
                        left: 0,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        height: '24px',
                        width: '4px',
                        backgroundColor: activeItemColor,
                        borderTopRightRadius: '4px',
                        borderBottomRightRadius: '4px',
                      } : {}
                    }}
                  >
                    <Box sx={{
                      minWidth: collapsed ? 0 : 32,
                      display: 'flex',
                      justifyContent: 'center',
                      color: 'inherit'
                    }}>
                      {React.cloneElement(item.icon as React.ReactElement, { sx: { fontSize: 22 } })}
                    </Box>
                    {!collapsed && (
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontWeight: isActive(item.path) ? 600 : 500,
                          fontSize: '0.9rem',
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
      <Box sx={{ p: 2, borderTop: '1px solid #f1f5f9' }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={() => { localStorage.clear(); window.location.assign('/login'); }}
          sx={{
            borderRadius: '12px',
            py: 1.2,
            textTransform: 'none',
            fontWeight: 600,
            color: '#64748b',
            borderColor: '#e2e8f0',
            justifyContent: collapsed ? 'center' : 'flex-start',
            '&:hover': {
              bgcolor: '#fee2e2',
              borderColor: '#fecaca',
              color: '#ef4444',
            },
            '& .MuiButton-startIcon': {
              margin: collapsed ? 0 : undefined
            }
          }}
        >
          {!collapsed && "Logout"}
        </Button>
        {!collapsed && (
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              textAlign: 'center',
              mt: 2,
              color: '#cbd5e1',
              fontSize: '0.7rem'
            }}
          >
            © 2024 GSY Pharma v1.0
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default Sidebar;
