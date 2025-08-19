import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
} from '@mui/material';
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
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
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
      // Mock data for now - replace with actual API calls
      setStats({
        totalUsers: 15,
        totalDoctors: 3,
        totalPatients: 12,
        totalAppointments: 25,
        pendingAppointments: 8,
        todayAppointments: 3,
      });

      setRecentUsers([
        { id: '1', email: 'dr.smith@medisync.com', firstName: 'John', lastName: 'Smith', role: 'DOCTOR', isActive: true },
        { id: '2', email: 'patient1@medisync.com', firstName: 'Alice', lastName: 'Brown', role: 'PATIENT', isActive: true },
        { id: '3', email: 'admin@medisync.com', firstName: 'Admin', lastName: 'User', role: 'ADMIN', isActive: true },
      ]);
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

  const StatCard = ({ title, value, icon, color }: { title: string; value: number; icon: string; color: string }) => (
    <Card sx={{ height: '100%', borderLeft: `4px solid ${color}` }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="h4" component="div" color="text.primary" gutterBottom>
              {value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {title}
            </Typography>
          </Box>
          <Box color={color} fontSize="2rem">
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const ActionCard = ({ title, subtitle, icon, onClick }: { title: string; subtitle: string; icon: string; onClick: () => void }) => (
    <Card sx={{ height: '100%', cursor: 'pointer', '&:hover': { boxShadow: 4 } }} onClick={onClick}>
      <CardContent sx={{ textAlign: 'center', py: 3 }}>
        <Box color="primary.main" mb={2} fontSize="2rem">
          {icon}
        </Box>
        <Typography variant="h6" component="div" gutterBottom>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography>Loading dashboard...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h3" component="h1" gutterBottom>
            Admin Dashboard
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Welcome back, {user?.email}
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="error"
          onClick={handleLogout}
        >
          Logout
        </Button>
      </Box>

      {/* Statistics Section */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        System Overview
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon="👥"
            color="#3498db"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Doctors"
            value={stats.totalDoctors}
            icon="🏥"
            color="#27ae60"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Patients"
            value={stats.totalPatients}
            icon="👤"
            color="#e74c3c"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Appointments"
            value={stats.totalAppointments}
            icon="📅"
            color="#f39c12"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Pending"
            value={stats.pendingAppointments}
            icon="⏳"
            color="#9b59b6"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard
            title="Today"
            value={stats.todayAppointments}
            icon="✅"
            color="#1abc9c"
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Quick Actions
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <ActionCard
            title="Manage Users"
            subtitle="Add, edit, or deactivate users"
            icon="👥"
            onClick={() => console.log('Manage Users clicked')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <ActionCard
            title="Doctor Management"
            subtitle="Manage doctor schedules and specializations"
            icon="🏥"
            onClick={() => console.log('Doctor Management clicked')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <ActionCard
            title="Reports"
            subtitle="View system analytics and reports"
            icon="📊"
            onClick={() => console.log('Reports clicked')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <ActionCard
            title="System Settings"
            subtitle="Configure system parameters"
            icon="⚙️"
            onClick={() => console.log('System Settings clicked')}
          />
        </Grid>
      </Grid>

      {/* Recent Users */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Recent Users
      </Typography>
      <Paper sx={{ mb: 4 }}>
        <List>
          {recentUsers.map((user) => (
            <ListItem key={user.id} divider>
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: getRoleColor(user.role) }}>
                  {user.firstName.charAt(0)}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={`${user.firstName} ${user.lastName}`}
                secondary={user.email}
              />
              <Box display="flex" alignItems="center" gap={2}>
                <Chip
                  label={user.role}
                  size="small"
                  color={getRoleColor(user.role) === '#e74c3c' ? 'error' : 'primary'}
                />
                <Chip
                  label={user.isActive ? 'Active' : 'Inactive'}
                  size="small"
                  color={user.isActive ? 'success' : 'default'}
                />
              </Box>
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* System Health */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        System Health
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              Database Status
            </Typography>
            <Chip label="Healthy" color="success" />
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              API Status
            </Typography>
            <Chip label="Online" color="success" />
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              Last Backup
            </Typography>
            <Typography variant="body2" color="text.secondary">
              2 hours ago
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

const getRoleColor = (role: string): string => {
  switch (role) {
    case 'ADMIN': return '#e74c3c';
    case 'DOCTOR': return '#27ae60';
    case 'PATIENT': return '#3498db';
    default: return '#7f8c8d';
  }
};
