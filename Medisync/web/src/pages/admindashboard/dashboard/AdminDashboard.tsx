import React from 'react';
import { Box, Typography, Tooltip, Badge, Avatar, Button, LinearProgress, Grid, Paper, IconButton } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { useAuth } from '../../../context/AuthContext';
import { useAdminDashboard } from '../logic/useAdminDashboard';
import MetricCard from '../UI/MetricCard';
import ActionAlert from '../UI/ActionAlert';
import RecentUsersTable from '../UI/RecentUsersTable';
import SystemHealthFooter from '../UI/SystemHealthFooter';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { stats, recentUsers, loading } = useAdminDashboard();

  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh' }}>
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
              <Avatar sx={{ bgcolor: '#3b82f6', cursor: 'pointer', '&:hover': { bgcolor: '#2563eb' } }} onClick={() => {}}>
                A
              </Avatar>
            </Tooltip>
            <Button variant="outlined" size="small" onClick={logout} sx={{ borderColor: '#e2e8f0', color: '#64748b', '&:hover': { borderColor: '#3b82f6', color: '#3b82f6' } }}>
              Logout
            </Button>
          </Box>
        </Box>

        {/* Metrics */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>Key Metrics</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 3, mb: 4 }}>
          <MetricCard title="Total Users" value={stats.totalUsers} subtitle="Active accounts" icon={<PeopleIcon />} color="#3b82f6" trend="+12% this week" onClick={() => {}} />
          <MetricCard title="Appointments" value={stats.totalAppointments} subtitle={`${stats.pendingAppointments} pending, ${stats.todayAppointments} today`} icon={<EventIcon />} color="#10b981" trend="+5% this week" onClick={() => {}} />
          <MetricCard title="Medical Staff" value={stats.totalDoctors} subtitle={`${stats.totalPatients} patients`} icon={<DashboardIcon />} color="#f59e0b" trend="2 new this month" onClick={() => {}} />
        </Box>

        {/* Action Center */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>Action Center</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 3, mb: 4 }}>
          <ActionAlert title="Pending Appointments" message={`${stats.pendingAppointments} appointments need your attention`} severity="warning" actionLabel="View Queue" onClick={() => {}} />
          <Paper sx={{ p: 3, textAlign: 'center', border: '1px solid #e2e8f0', cursor: 'pointer', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: 3, borderColor: '#3b82f6' } }}>
            <Box sx={{ color: '#3b82f6', mb: 2, fontSize: '2rem' }}>
              <AddIcon />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', mb: 1 }}>Add New User</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>Create doctor or patient accounts</Typography>
          </Paper>
          <Paper sx={{ p: 3, textAlign: 'center', border: '1px solid #e2e8f0', cursor: 'pointer', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: 3, borderColor: '#3b82f6' } }}>
            <Box sx={{ color: '#3b82f6', mb: 2, fontSize: '2rem' }}>
              <ScheduleIcon />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', mb: 1 }}>Manage Schedules</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>Update doctor availability</Typography>
          </Paper>
        </Box>

        {/* Recent Users */}
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>Recent Users</Typography>
        <RecentUsersTable users={recentUsers} />

        {/* Footer */}
        <SystemHealthFooter />
    </Box>
  );
}


