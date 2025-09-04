import React, { useState, useEffect } from 'react';
import { 
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Chip,
  IconButton,
  Collapse,
  Divider,
  Tooltip,
  Badge,
  LinearProgress,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Event as EventIcon,
  Settings as SettingsIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Add as AddIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  TrendingUp as TrendingUpIcon,
  Person as PersonIcon,
  LocalHospital as HospitalIcon,
  Notifications as NotificationsIcon,
} from '@mui/icons-material';
import { getDashboardStats, getRecentUsers } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';

interface DashboardStats {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  pendingAppointments: number;
  todayAppointments: number;
}

interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalDoctors: 0,
    totalPatients: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    todayAppointments: 0,
  });
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const statsData = await getDashboardStats();
      const recentUsersData = await getRecentUsers();
      setStats(statsData);
      setRecentUsers(recentUsersData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const toggleSidebar = () => setSidebarCollapsed(!sidebarCollapsed);

  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f8fafc' }}>
      {/* Fixed Collapsible Sidebar */}
      <Box
        sx={{
          width: sidebarCollapsed ? 70 : 280,
          bgcolor: '#1e293b',
          transition: 'width 0.3s ease',
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          zIndex: 1200,
          boxShadow: 2,
        }}
      >
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {!sidebarCollapsed && (
            <Typography variant="h6" sx={{ color: 'white', fontWeight: 600 }}>
              MediSync
            </Typography>
          )}
          <IconButton
            onClick={toggleSidebar}
            sx={{ color: 'white', ml: 'auto' }}
            size="small"
          >
            {sidebarCollapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </IconButton>
        </Box>

        <Divider sx={{ bgcolor: '#334155' }} />

        <Box sx={{ 
          p: 2, 
          mt: 2,
          height: 'calc(100vh - 80px)', // Account for header height
          overflowY: 'auto', // Allow scrolling if content is too long
          '&::-webkit-scrollbar': {
            width: '4px',
          },
          '&::-webkit-scrollbar-track': {
            background: '#334155',
          },
          '&::-webkit-scrollbar-thumb': {
            background: '#64748b',
            borderRadius: '2px',
          },
        }}>
          <SidebarItem
            icon={<DashboardIcon />}
            label="Dashboard"
            active={true}
            collapsed={sidebarCollapsed}
            onClick={() => {}}
          />
          <SidebarItem
            icon={<PeopleIcon />}
            label="Users"
            active={false}
            collapsed={sidebarCollapsed}
            onClick={() => {}}
          />
          <SidebarItem
            icon={<EventIcon />}
            label="Appointments"
            active={false}
            collapsed={sidebarCollapsed}
            onClick={() => {}}
          />
          <SidebarItem
            icon={<ScheduleIcon />}
            label="Schedules"
            active={false}
            collapsed={sidebarCollapsed}
            onClick={() => {}}
          />
          
          <Divider sx={{ bgcolor: '#334155', my: 2 }} />
          
          <SidebarItem
            icon={<SettingsIcon />}
            label="Settings"
            active={false}
            collapsed={sidebarCollapsed}
            onClick={() => {}}
          />
        </Box>
      </Box>

      {/* Main Content with left margin for fixed sidebar */}
      <Box sx={{ 
        flex: 1, 
        p: 3, 
        ml: sidebarCollapsed ? '70px' : '280px', // Account for fixed sidebar width
        transition: 'margin-left 0.3s ease'
      }}>
      {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>
              Welcome back, Admin!
          </Typography>
            <Typography variant="body1" sx={{ color: '#64748b' }}>
              Here's what's happening with your system today
          </Typography>
        </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Tooltip title="Notifications">
              <IconButton sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}>
                <Badge badgeContent={3} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Profile & Settings">
              <Avatar
                sx={{
                  bgcolor: '#3b82f6',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: '#2563eb' },
                }}
                onClick={() => {}}
              >
                A
              </Avatar>
            </Tooltip>
        <Button
              variant="outlined"
              size="small"
          onClick={handleLogout}
              sx={{
                borderColor: '#e2e8f0',
                color: '#64748b',
                '&:hover': {
                  borderColor: '#3b82f6',
                  color: '#3b82f6',
                },
              }}
        >
          Logout
        </Button>
          </Box>
      </Box>

        {/* Key Metrics */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>
          Key Metrics
      </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 3, mb: 4 }}>
          <MetricCard
            title="Total Users"
            value={stats.totalUsers}
            subtitle="Active accounts"
            icon={<PeopleIcon />}
            color="#3b82f6"
            trend="+12% this week"
            onClick={() => {}}
          />
          <MetricCard
            title="Appointments"
            value={stats.totalAppointments}
            subtitle={`${stats.pendingAppointments} pending, ${stats.todayAppointments} today`}
            icon={<EventIcon />}
            color="#10b981"
            trend="+5% this week"
            onClick={() => {}}
          />
          <MetricCard
            title="Medical Staff"
            value={stats.totalDoctors}
            subtitle={`${stats.totalPatients} patients`}
            icon={<HospitalIcon />}
            color="#f59e0b"
            trend="2 new this month"
            onClick={() => {}}
          />
        </Box>

        {/* Action Center */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>
          Action Center
      </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 3, mb: 4 }}>
          <ActionAlert
            title="Pending Appointments"
            message={`${stats.pendingAppointments} appointments need your attention`}
            severity="warning"
            actionLabel="View Queue"
            onClick={() => {}}
          />
          <ActionCard
            title="Add New User"
            subtitle="Create doctor or patient accounts"
            icon={<AddIcon />}
            onClick={() => {}}
          />
          <ActionCard
            title="Manage Schedules"
            subtitle="Update doctor availability"
            icon={<ScheduleIcon />}
            onClick={() => {}}
          />
        </Box>

        {/* Recent Users Table */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>
        Recent Users
      </Typography>
        <TableContainer component={Paper} sx={{ boxShadow: 2, borderRadius: 2, mb: 4 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f8fafc' }}>
                <TableCell sx={{ fontWeight: 600 }}>User</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
          {recentUsers.map((user) => (
                <TableRow key={user.id} sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: getRoleColor(user.role), width: 32, height: 32 }}>
                  {user.first_name.charAt(0)}
                </Avatar>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {user.first_name} {user.last_name}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      {user.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                <Chip
                  label={user.role}
                  size="small"
                      sx={{
                        bgcolor: getRoleChipColor(user.role),
                        color: 'white',
                        fontWeight: 500,
                      }}
                    />
                  </TableCell>
                  <TableCell>
                <Chip
                  label={user.is_active ? 'Active' : 'Inactive'}
                  size="small"
                  color={user.is_active ? 'success' : 'default'}
                      icon={user.is_active ? <CheckCircleIcon /> : <WarningIcon />}
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="View Profile">
                        <IconButton size="small" sx={{ color: '#64748b' }}>
                          <ViewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit User">
                        <IconButton size="small" sx={{ color: '#64748b' }}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
              </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* System Health Footer */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          p: 2,
          bgcolor: 'white',
          borderRadius: 2,
          boxShadow: 1,
          border: '1px solid #e2e8f0'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                Database: Healthy
      </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                API: Online
            </Typography>
            </Box>
          </Box>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Last Backup: 2 hours ago
            </Typography>
        </Box>
      </Box>
    </Box>
  );
}

// Sidebar Item Component
const SidebarItem = ({ 
  icon, 
  label, 
  active, 
  collapsed, 
  onClick 
}: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  collapsed: boolean; 
  onClick: () => void; 
}) => (
  <Box
    onClick={onClick}
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      p: 2,
      borderRadius: 2,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      bgcolor: active ? '#3b82f6' : 'transparent',
      color: active ? 'white' : '#94a3b8',
      '&:hover': {
        bgcolor: active ? '#2563eb' : '#334155',
        color: 'white',
      },
      mb: 1,
    }}
  >
    {icon}
    {!collapsed && (
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
    )}
  </Box>
);

// Metric Card Component
const MetricCard = ({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color, 
  trend, 
  onClick 
}: { 
  title: string; 
  value: number; 
  subtitle: string; 
  icon: React.ReactNode; 
  color: string; 
  trend: string; 
  onClick: () => void; 
}) => (
  <Card
    sx={{
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: 4,
      },
      border: '1px solid #e2e8f0',
    }}
    onClick={onClick}
  >
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ color, p: 1, borderRadius: 2, bgcolor: `${color}15` }}>
          {icon}
        </Box>
        <Typography variant="body2" sx={{ color: '#10b981', fontWeight: 500 }}>
          {trend}
        </Typography>
      </Box>
      <Typography variant="h3" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>
        {value}
      </Typography>
      <Typography variant="h6" sx={{ color: '#1e293b', mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748b' }}>
        {subtitle}
      </Typography>
    </CardContent>
  </Card>
);

// Action Alert Component
const ActionAlert = ({ 
  title, 
  message, 
  severity, 
  actionLabel, 
  onClick 
}: { 
  title: string; 
  message: string; 
  severity: 'warning' | 'error' | 'info'; 
  actionLabel: string; 
  onClick: () => void; 
}) => (
  <Card
    sx={{
      bgcolor: severity === 'warning' ? '#fef3c7' : '#fee2e2',
      border: `1px solid ${severity === 'warning' ? '#f59e0b' : '#ef4444'}`,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: 3,
      },
    }}
    onClick={onClick}
  >
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
        <WarningIcon sx={{ color: '#f59e0b', fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: '#92400e' }}>
          {title}
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ color: '#92400e', mb: 3 }}>
        {message}
      </Typography>
      <Button
        variant="contained"
        size="small"
        sx={{
          bgcolor: '#f59e0b',
          color: 'white',
          '&:hover': { bgcolor: '#d97706' },
        }}
      >
        {actionLabel}
      </Button>
    </CardContent>
  </Card>
);

// Action Card Component
const ActionCard = ({ 
  title, 
  subtitle, 
  icon, 
  onClick 
}: { 
  title: string; 
  subtitle: string; 
  icon: React.ReactNode; 
  onClick: () => void; 
}) => (
  <Card
    sx={{
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      border: '1px solid #e2e8f0',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: 3,
        borderColor: '#3b82f6',
      },
    }}
    onClick={onClick}
  >
    <CardContent sx={{ p: 3, textAlign: 'center' }}>
      <Box sx={{ color: '#3b82f6', mb: 2, fontSize: '2rem' }}>
        {icon}
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748b' }}>
        {subtitle}
      </Typography>
    </CardContent>
  </Card>
);

const getRoleColor = (role: string): string => {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    default: return '#64748b';
  }
};

const getRoleChipColor = (role: string): string => {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    default: return '#64748b';
  }
};
