import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Tooltip, Badge, Avatar, Button, LinearProgress, Grid, Paper, IconButton } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import QueueIcon from '@mui/icons-material/Queue';
import { useAuth } from '../../../context/AuthContext';
import { useAdminDashboard, AdminUserRow } from '../logic/useAdminDashboard';
import MetricCard from '../UI/MetricCard';
import MetricGroup from '../UI/MetricGroup';
import ActionAlert from '../UI/ActionAlert';
import MonthYearFilter from '../../posadmin/dashboard/UI/MonthYearFilter';
import TrendsAnalytics from '../UI/TrendsAnalytics';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = React.useState(() => {
    // Use October 2025 for testing since sample data is in that month
    return { doctorId: '', month: 9, year: 2025 }; // October 2025 (0-based month)
  });
  const [userFilter, setUserFilter] = React.useState({ gender: '' });
  const { stats, recentUsers, allDoctors, loading } = useAdminDashboard(filter, userFilter);


  if (loading) {
    return (
      <Box sx={{ width: '100%', p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      bgcolor: '#f8fafc', 
      minHeight: '100vh', 
      height: '100%',
      display: 'flex', 
      flexDirection: 'column',
      position: 'relative',
      overflowY: 'auto',
      overflowX: 'hidden'
    }}>
      {/* Fixed Floating Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 24, // Match mt: 3 (24px) to maintain spacing from top
        zIndex: 1000,
        mx: 3,
        mt: 3,
        mb: 2,
        alignSelf: 'stretch',
        flexShrink: 0
      }}>
        <Box sx={{
          bgcolor: 'white',
          backdropFilter: 'blur(10px)',
          borderRadius: 3,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.08)',
          border: '1px solid #e5e7eb',
          p: 3,
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: '0 6px 16px rgba(0,0,0,0.12), 0 3px 6px rgba(0,0,0,0.1)'
          }
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 0 }}>
                      Welcome back, Superadmin!
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Metrics: MetricGroup first, Total Users second */}
      <Box sx={{ p: 3, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, mb: 4, alignItems: 'stretch', width: '100%' }}>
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
            thisWeekAppointments={stats.thisWeekAppointments}
            appointmentsByStatus={stats.appointmentsByStatus}
            queueStats={stats.queueStats}
            approvalRate={stats.approvalRate}
            avgLeadTime={stats.avgLeadTime}
            trend={stats.trend}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, overflow: 'hidden' }}>
          <Box
            component={Paper}
            elevation={0}
            sx={{
              p: 0,
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 3,
              bgcolor: 'white',
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
              position: 'relative',
              boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
              transition: 'all 0.3s ease',
              flex: 1,
              minHeight: 0,
              '&:hover': {
                boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.08)'
              }
            }}
          >
            {/* Header Section */}
            <Box sx={{ 
              p: 2, 
              background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
              borderBottom: '1px solid #e5e7eb',
              flexShrink: 0
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box sx={{ 
                  bgcolor: '#0ea5e9', 
                  color: 'white', 
                  p: 1, 
                  borderRadius: 2, 
                  mr: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3)',
                  width: 40,
                  height: 40
                }}>
                  <PeopleIcon sx={{ fontSize: 20 }} />
                </Box>
                <Box>
                  <Typography variant="h4" sx={{ 
                    fontWeight: 800, 
                    color: '#0f172a', 
                    mb: 0,
                    fontSize: '1.875rem',
                    lineHeight: 1.2
                  }}>
                    {stats.totalUsers}
                  </Typography>
                  <Typography variant="body2" sx={{ 
                    fontWeight: 600, 
                    color: '#64748b', 
                    fontSize: '0.875rem',
                    mt: 0.25
                  }}>
                    Total Users
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* User Analytics Section */}
            <Box sx={{ 
              p: 2, 
              background: '#ffffff',
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center'
            }}>
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr', 
                gap: 1.25 
              }}>
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#f0fdf4',
                  border: '1px solid #10b98120',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.12)',
                    borderColor: '#10b98130'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#10b981',
                      boxShadow: '0 0 6px rgba(16, 185, 129, 0.5)'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 600,
                      fontSize: '0.875rem'
                    }}>
                      Doctors
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#10b981',
                    fontSize: '1.25rem'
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
                  bgcolor: '#eff6ff',
                  border: '1px solid #3b82f620',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(59, 130, 246, 0.12)',
                    borderColor: '#3b82f630'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#3b82f6',
                      boxShadow: '0 0 6px rgba(59, 130, 246, 0.5)'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 600,
                      fontSize: '0.875rem'
                    }}>
                      Patients
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#3b82f6',
                    fontSize: '1.25rem'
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
                  bgcolor: '#f5f3ff',
                  border: '1px solid #8b5cf620',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(139, 92, 246, 0.12)',
                    borderColor: '#8b5cf630'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#8b5cf6',
                      boxShadow: '0 0 6px rgba(139, 92, 246, 0.5)'
                    }} />
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontWeight: 600,
                      fontSize: '0.875rem'
                    }}>
                      Active Users
                    </Typography>
                  </Box>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#8b5cf6',
                    fontSize: '1.25rem'
                  }}>
                    {stats.totalUsers}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          {/* Quick Actions Row */}
          <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            bgcolor: 'white',
            borderRadius: 3,
            border: '1px solid #e5e7eb',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
            overflow: 'hidden',
            position: 'relative',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.08)'
            }
          }}>
            {/* Header */}
            <Box sx={{ 
              p: 2, 
              background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
              borderBottom: '1px solid #e5e7eb',
              flexShrink: 0
            }}>
              <Typography variant="h6" sx={{ 
                color: '#0f172a', 
                fontWeight: 700, 
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <DashboardIcon sx={{ color: '#0ea5e9', fontSize: 20 }} />
                Quick Actions
              </Typography>
            </Box>
            
            {/* Buttons Grid */}
            <Box sx={{
              flex: 1,
              p: 2,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
              gap: 1.5,
              alignItems: 'stretch',
              minHeight: 0
            }}>
              <Button 
                startIcon={<AddIcon />} 
                variant="contained" 
                onClick={() => navigate('/admin/users')}
                sx={{ 
                  bgcolor: '#0ea5e9',
                  color: 'white',
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3)',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#0284c7',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 4px 12px rgba(14, 165, 233, 0.4)'
                  }
                }}
              >
                Add User
              </Button>
              
              <Button 
                startIcon={<AssignmentIcon />} 
                variant="outlined" 
                onClick={() => navigate('/admin/medical-records')}
                sx={{ 
                  borderColor: '#3b82f6',
                  color: '#3b82f6',
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#2563eb',
                    bgcolor: '#eff6ff',
                    color: '#2563eb',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(59, 130, 246, 0.2)'
                  }
                }}
              >
                Medical Records
              </Button>
              
              <Button 
                startIcon={<MonitorHeartIcon />} 
                variant="outlined" 
                onClick={() => navigate('/admin/vitals')}
                sx={{ 
                  borderColor: '#10b981',
                  color: '#10b981',
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#059669',
                    bgcolor: '#f0fdf4',
                    color: '#059669',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.2)'
                  }
                }}
              >
                Vitals
              </Button>
              
              <Button 
                startIcon={<QueueIcon />} 
                variant="outlined" 
                onClick={() => navigate('/admin/queueing')}
                sx={{ 
                  borderColor: '#8b5cf6',
                  color: '#8b5cf6',
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#7c3aed',
                    bgcolor: '#f5f3ff',
                    color: '#7c3aed',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(139, 92, 246, 0.2)'
                  }
                }}
              >
                Queue Management
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Trends / Analytics Section */}
      <Box sx={{ px: 3, pb: 3 }}>
        <TrendsAnalytics 
          appointmentTrend={stats.trend || []}
          appointmentsByStatus={stats.appointmentsByStatus || {}}
          queueTrend={stats.queueTrend || []}
          queueStats={stats.queueStats}
        />
      </Box>
    </Box>
  );
}


