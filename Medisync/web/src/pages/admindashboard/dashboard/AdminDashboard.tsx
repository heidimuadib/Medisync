import React from 'react';
import { Box, Typography, Tooltip, Badge, Avatar, Button, LinearProgress, Grid, Paper, IconButton, FormControl, Select, MenuItem, InputLabel } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { useAuth } from '../../../context/AuthContext';
import { useAdminDashboard, AdminUserRow } from '../logic/useAdminDashboard';
import MetricCard from '../UI/MetricCard';
import MetricGroup from '../UI/MetricGroup';
import ActionAlert from '../UI/ActionAlert';
import RecentUsersTable from '../UI/RecentUsersTable';
import MonthYearFilter from '../../posadmin/dashboard/UI/MonthYearFilter';
import TrendsAnalytics from '../UI/TrendsAnalytics';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [filter, setFilter] = React.useState(() => {
    // Use October 2025 for testing since sample data is in that month
    return { doctorId: '', month: 9, year: 2025 }; // October 2025 (0-based month)
  });
  const [userFilter, setUserFilter] = React.useState({ gender: '' });
  const { stats, recentUsers, allDoctors, loading } = useAdminDashboard(filter, userFilter);

  // Debug logging
  React.useEffect(() => {
    console.log('Current filters:', { filter, userFilter });
  }, [filter, userFilter]);

  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#f8fafc', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Fixed Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        bgcolor: 'rgba(255,255,255,0.96)',
        backdropFilter: 'blur(2px)',
        borderRadius: '12px',
        boxShadow: 2,
        mb: 2,
        p: 3
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 0 }}>
              Welcome back, Admin!
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Metrics: MetricGroup first, Total Users second */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, mb: 4, alignItems: 'stretch', width: '100%' }}>
        <Box sx={{ flex: 2, minWidth: 0, height: '100%' }}>
          <MetricGroup
            doctors={allDoctors}
            selectedDoctor={filter.doctorId}
            selectedMonth={filter.month}
            selectedYear={filter.year}
            onFilterChange={setFilter}
            appointments={stats.totalAppointments}
            pendingAppointments={stats.pendingAppointments}
            todayAppointments={stats.todayAppointments}
            appointmentsByStatus={stats.appointmentsByStatus}
            queueStats={stats.queueStats}
            approvalRate={stats.approvalRate}
            avgLeadTime={stats.avgLeadTime}
            trend={stats.trend}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, height: '100%' }}>
          <Box
            component={Paper}
            elevation={0}
            sx={{
              p: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 4,
              bgcolor: 'white',
              border: '1px solid #f1f5f9',
              overflow: 'hidden',
              position: 'relative',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: 'linear-gradient(90deg, #3b82f6 0%, #1d4ed8 100%)',
              }
            }}
          >
            {/* Header Section */}
            <Box sx={{ 
              p: 3, 
              pb: 2,
              background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
              borderBottom: '1px solid #f1f5f9'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Box sx={{ 
                    bgcolor: '#3b82f6', 
                    color: 'white', 
                    p: 1.5, 
                    borderRadius: 3, 
                    mr: 2.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                    width: 48,
                    height: 48
                  }}>
                    <PeopleIcon sx={{ fontSize: 24 }} />
                  </Box>
                  <Box>
                    <Typography variant="h3" sx={{ 
                      fontWeight: 800, 
                      color: '#0f172a', 
                      mb: 0.5,
                      fontSize: '2.5rem',
                      lineHeight: 1
                    }}>
                      {stats.totalUsers}
                    </Typography>
                    <Typography variant="h6" sx={{ 
                      fontWeight: 600, 
                      color: '#334155', 
                      mb: 0.5,
                      fontSize: '1.1rem'
                    }}>
                      Total Users
                    </Typography>
                  </Box>
                </Box>
                
                {/* Gender Filter */}
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel id="gender-label">Gender</InputLabel>
                  <Select
                    labelId="gender-label"
                    value={userFilter.gender}
                    label="Gender"
                    onChange={e => setUserFilter({ gender: e.target.value })}
                  >
                    <MenuItem value=''>All Genders</MenuItem>
                    <MenuItem value='MALE'>Male</MenuItem>
                    <MenuItem value='FEMALE'>Female</MenuItem>
                    <MenuItem value='OTHER'>Other</MenuItem>
                    <MenuItem value='NON_BINARY'>Non-binary</MenuItem>
                    <MenuItem value='PREFER_NOT_TO_SAY'>Prefer not to say</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {/* User Analytics Section */}
            <Box sx={{ 
              p: 2, 
              pt: 1,
              background: '#ffffff'
            }}>
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr', 
                gap: 1 
              }}>
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#f8fafc',
                  border: '1px solid #f1f5f9',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#f1f5f9',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#10b981'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 500,
                      fontSize: '0.875rem'
                    }}>
                      Doctors
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.125rem'
                  }}>
                    {stats.totalDoctors}
                  </Typography>
                </Box>
                
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#ffffff',
                  border: '1px solid #f1f5f9',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#f1f5f9',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#3b82f6'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 500,
                      fontSize: '0.875rem'
                    }}>
                      Patients
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.125rem'
                  }}>
                    {stats.totalPatients}
                  </Typography>
                </Box>
                
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#f8fafc',
                  border: '1px solid #f1f5f9',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#f1f5f9',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#8b5cf6'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 500,
                      fontSize: '0.875rem'
                    }}>
                      Active Users
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.125rem'
                  }}>
                    {stats.totalUsers}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          {/* Quick Actions Row */}
          <Box sx={{
            mt: 2,
            mb: 3,
            display: 'flex',
            flexDirection: 'column',
            height: 260,
            gap: 0,
            py: 0,
            px: 0,
            bgcolor: 'rgba(255,255,255,0.5)',
            backdropFilter: 'blur(10px)',
            borderRadius: 3,
            boxShadow: '0 4px 24px rgba(59,130,246,0.09)',
            border: '1px solid #e0e7ef',
            alignItems: 'stretch',
            justifyContent: 'flex-start',
            overflow: 'hidden'
          }}>
            <Box sx={{ px: 3, pt: 2.5, pb: 1 }}>
              <Typography variant="h6" sx={{ color: '#3b82f6', fontWeight: 800, letterSpacing: 0.5, fontSize: '1.05rem' }}>
                Quick Actions
              </Typography>
            </Box>
            <Box sx={{
              flex: 1,
              display: 'flex',
              gap: 2,
              py: 1.5,
              px: 2,
              alignItems: 'center',
              flexWrap: { xs: 'nowrap', md: 'wrap' },
              overflowX: 'auto',
              justifyContent: 'flex-start' // Or 'center' for centered
            }}>
              <Button startIcon={<AddIcon />} variant="contained" color="primary" sx={{ minWidth: 150, borderRadius: 2, boxShadow: 2, mr:1, whiteSpace: 'nowrap' }}>Add User</Button>
              <Button startIcon={<DashboardIcon />} variant="outlined" color="primary" sx={{ minWidth: 160, borderRadius: 2, boxShadow: 1, whiteSpace: 'nowrap' }}>Export Users</Button>
              <Button startIcon={<PeopleIcon />} variant="outlined" color="secondary" sx={{ minWidth: 170, borderRadius: 2, boxShadow: 1, whiteSpace: 'nowrap' }}>Invite Doctor</Button>
              <Button startIcon={<NotificationsIcon />} variant="outlined" color="info" sx={{ minWidth: 180, borderRadius: 2, boxShadow: 1, whiteSpace: 'nowrap' }}>Send Announcement</Button>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Trends / Analytics Section */}
      <TrendsAnalytics />
      <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 3 }}>Recent Users</Typography>
      <RecentUsersTable users={recentUsers} />
      {/* Footer (if any) */}
    </Box>
  );
}


