import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Paper, LinearProgress } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AssignmentIcon from '@mui/icons-material/Assignment';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import QueueIcon from '@mui/icons-material/Queue';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import MedicalInformationIcon from '@mui/icons-material/MedicalInformation';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { useAuth } from '../../../context/AuthContext';
import { useAdminDashboard } from '../logic/useAdminDashboard';
import { useAdminQueue } from '../../adminsharedqueueingandappointment/hooks/useAdminQueue';
import { useAdminAppointments } from '../../adminappointments/logic/useAdminAppointments';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter] = React.useState<{ doctorId: string; month: number; year: number }>(() => {
    const now = new Date();
    return { doctorId: '', month: now.getMonth(), year: now.getFullYear() };
  });
  const [userFilter] = React.useState({ gender: '' });
  
  // Dashboard system stats from backend
  const { stats, loading } = useAdminDashboard(filter, userFilter);

  // Queue data (Today's active queue)
  const { queue: queueData, isLoading: loadingQueue } = useAdminQueue({});
  
  const queueStatsLocal = React.useMemo(() => {
    const waiting = queueData.filter(q => q.status === 'WAITING').length;
    const inProgress = queueData.filter(q => q.status === 'SERVING' || q.status === 'CALLING').length;
    const completed = queueData.filter(q => q.status === 'DONE').length;
    const skipped = queueData.filter(q => q.status === 'SKIPPED' || q.status === 'CANCELLED').length;
    return { waiting, inProgress, completed, skipped };
  }, [queueData]);

  // Appointments data (Today's appointments)
  const {
    appointments,
    loadingAppointments,
  } = useAdminAppointments();
  
  const todayAppointments = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return appointments.filter((appt: any) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return false;
      const date = new Date(apptDate);
      date.setHours(0, 0, 0, 0);
      return date.getTime() === today.getTime();
    });
  }, [appointments]);

  const appointmentStatsLocal = React.useMemo(() => {
    const pending = todayAppointments.filter((a: any) => a.status === 'PENDING').length;
    const approved = todayAppointments.filter((a: any) => a.status === 'APPROVED' || a.status === 'SCHEDULED' || a.status === 'CONFIRMED').length;
    const completed = todayAppointments.filter((a: any) => a.status === 'COMPLETED').length;
    const cancelled = todayAppointments.filter((a: any) => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length;
    return { pending, approved, completed, cancelled };
  }, [todayAppointments]);

  if (loading || loadingQueue || loadingAppointments) {
    return (
      <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#f8fafc' }}>
        <LinearProgress sx={{ width: '200px', mb: 2, borderRadius: 2 }} />
        <Typography variant="subtitle1" sx={{ color: '#64748b', fontWeight: 600 }}>Loading global overview...</Typography>
      </Box>
    );
  }

  // System Overview Cards Style
  const metricCardStyle = (gradient: string, shadowColor: string) => ({
    p: 3,
    borderRadius: '24px',
    background: gradient,
    color: 'white',
    boxShadow: `0 10px 30px ${shadowColor}`,
    position: 'relative',
    overflow: 'hidden',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: '1px solid rgba(255,255,255,0.1)',
    cursor: 'default',
    '&:hover': {
      transform: 'translateY(-5px) scale(1.02)',
      boxShadow: `0 20px 40px ${shadowColor.replace('0.25', '0.4').replace('0.15', '0.3')}`
    }
  });

  return (
    <Box sx={{
      background: '#f8fafc',
      minHeight: '100vh',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflowY: 'auto',
      overflowX: 'hidden',
      '&::-webkit-scrollbar': { display: 'none' },
      scrollbarWidth: 'none',
      msOverflowStyle: 'none',
      pb: 8
    }}>
      {/* Premium Header */}
      <Box sx={{
        position: 'sticky',
        top: 24,
        zIndex: 1000,
        mx: 3,
        mt: 3,
        mb: 4,
        alignSelf: 'stretch',
        flexShrink: 0
      }}>
        <Box sx={{
          bgcolor: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(24px)',
          borderRadius: '24px',
          boxShadow: '0 4px 24px -1px rgba(0, 0, 0, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.6)',
          p: { xs: 3, md: 4 },
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'all 0.3s ease',
        }}>
          <Box>
            <Typography variant="h3" sx={{
              fontWeight: 900,
              background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              mb: 1,
              letterSpacing: '-0.03em'
            }}>
              Global Command Center
            </Typography>
            <Typography variant="subtitle1" sx={{ color: '#64748b', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981', boxShadow: '0 0 12px #10b981' }} />
              Real-time snapshot of MediSync operations
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 3, md: 4 }, display: 'flex', flexDirection: 'column', gap: 5 }}>
        
        {/* A. TODAY OVERVIEW (PRIMARY SECTION) */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#eff6ff', color: '#3b82f6' }}>
              <TrendingUpIcon />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Today's Clinical Activity
            </Typography>
          </Box>
          
          <Grid container spacing={3}>
            {/* Queue Summary - Premium Glass Card */}
            <Grid item xs={12} lg={6}>
              <Paper sx={{
                p: { xs: 3, md: 4 },
                borderRadius: '28px',
                background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.05)',
                boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Decorative blobs */}
                <Box sx={{ position: 'absolute', top: -100, right: -100, width: 250, height: 250, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)' }} />
                <Box sx={{ position: 'absolute', bottom: -100, left: -100, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%)' }} />
                
                <Box sx={{ position: 'relative', zIndex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 4, display: 'flex', alignItems: 'center', gap: 1.5, letterSpacing: '0.02em', color: '#e2e8f0' }}>
                    <QueueIcon sx={{ color: '#8b5cf6', fontSize: 28 }} /> TODAY'S QUEUE SUMMARY
                  </Typography>
                  <Grid container spacing={3}>
                    {[
                      { label: 'Wait List', value: queueStatsLocal.waiting, icon: <HourglassEmptyIcon fontSize="small"/>, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
                      { label: 'Serving', value: queueStatsLocal.inProgress, icon: <PlayArrowIcon fontSize="small"/>, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.1)' },
                      { label: 'Completed', value: queueStatsLocal.completed, icon: <CheckCircleIcon fontSize="small"/>, color: '#34d399', bg: 'rgba(52, 211, 153, 0.1)' },
                      { label: 'Skipped', value: queueStatsLocal.skipped, icon: <CancelIcon fontSize="small"/>, color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.1)' }
                    ].map((stat, i) => (
                      <Grid item xs={6} sm={3} key={i}>
                        <Box sx={{
                          p: 2.5,
                          borderRadius: '20px',
                          bgcolor: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          backdropFilter: 'blur(10px)',
                          textAlign: 'center',
                          transition: 'transform 0.2s',
                          '&:hover': { transform: 'translateY(-4px)', bgcolor: 'rgba(255,255,255,0.06)' }
                        }}>
                          <Box sx={{ display: 'inline-flex', p: 1, borderRadius: '12px', bgcolor: stat.bg, color: stat.color, mb: 2 }}>
                            {stat.icon}
                          </Box>
                          <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, color: 'white', letterSpacing: '-0.02em' }}>{stat.value}</Typography>
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{stat.label}</Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Paper>
            </Grid>

            {/* Appointment Summary - Premium Light Card */}
            <Grid item xs={12} lg={6}>
              <Paper sx={{
                p: { xs: 3, md: 4 },
                borderRadius: '28px',
                background: 'white',
                border: '1px solid #e2e8f0',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.04)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ position: 'absolute', top: 0, right: 0, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
                
                <Box sx={{ position: 'relative', zIndex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 4, display: 'flex', alignItems: 'center', gap: 1.5, letterSpacing: '0.02em', color: '#1e293b' }}>
                    <EventIcon sx={{ color: '#3b82f6', fontSize: 28 }} /> APPOINTMENT SCHEDULE
                  </Typography>
                  <Grid container spacing={3}>
                    {[
                      { label: 'Pending Request', value: appointmentStatsLocal.pending, color: '#f59e0b', gradient: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' },
                      { label: 'Auto-Approved', value: appointmentStatsLocal.approved, color: '#0ea5e9', gradient: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)' },
                      { label: 'Visited/Done', value: appointmentStatsLocal.completed, color: '#10b981', gradient: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' },
                      { label: 'No Shows/Clash', value: appointmentStatsLocal.cancelled, color: '#ef4444', gradient: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)' }
                    ].map((stat, i) => (
                      <Grid item xs={6} sm={3} key={i}>
                        <Box sx={{
                          p: 2.5,
                          borderRadius: '20px',
                          background: stat.gradient,
                          boxShadow: `0 4px 12px ${stat.color}15`,
                          textAlign: 'center',
                          border: '1px solid rgba(255,255,255,0.5)',
                          transition: 'transform 0.2s',
                          '&:hover': { transform: 'translateY(-4px)' }
                        }}>
                          <Typography variant="h3" sx={{ fontWeight: 900, mb: 1, color: stat.color, letterSpacing: '-0.02em' }}>{stat.value}</Typography>
                          <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, lineHeight: 1.2, display: 'block' }}>{stat.label.split(' ')[0]}</Typography>
                          {stat.label.split(' ')[1] && <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>{stat.label.split(' ')[1]}</Typography>}
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* B. SYSTEM OVERVIEW (SECONDARY) & C. ACTIVITY SUMMARY */}
        <Grid container spacing={4}>
          <Grid item xs={12} lg={8}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#f0fdf4', color: '#10b981' }}>
                  <MonitorHeartIcon />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  Infrastructure Overview
                </Typography>
              </Box>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={4}>
                  <Paper sx={metricCardStyle('linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', 'rgba(59, 130, 246, 0.25)')}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                        <PeopleIcon sx={{ color: 'white' }} />
                      </Box>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-1px' }}>{stats.totalUsers}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>Global Registered Users</Typography>
                    {/* Deco */}
                    <Box sx={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, transform: 'rotate(-15deg)' }}>
                      <PeopleIcon sx={{ fontSize: 140 }} />
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Paper sx={metricCardStyle('linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', 'rgba(6, 182, 212, 0.25)')}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                        <LocalHospitalIcon sx={{ color: 'white' }} />
                      </Box>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-1px' }}>{stats.totalDoctors}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>Active Doctors</Typography>
                    <Box sx={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, transform: 'rotate(-15deg)' }}>
                      <LocalHospitalIcon sx={{ fontSize: 140 }} />
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Paper sx={metricCardStyle('linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', 'rgba(139, 92, 246, 0.25)')}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                        <PeopleIcon sx={{ color: 'white' }} />
                      </Box>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-1px' }}>{stats.totalPatients}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>Patients With Records</Typography>
                    <Box sx={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, transform: 'rotate(-15deg)' }}>
                      <PeopleIcon sx={{ fontSize: 140 }} />
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Paper sx={metricCardStyle('linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', 'rgba(245, 158, 11, 0.25)')}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                        <AssignmentIcon sx={{ color: 'white' }} />
                      </Box>
                    </Box>
                    <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-1px' }}>{stats.totalStaff || 0}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>Clinical Staff Members</Typography>
                    <Box sx={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, transform: 'rotate(-15deg)' }}>
                      <AssignmentIcon sx={{ fontSize: 140 }} />
                    </Box>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={8}>
                  <Paper sx={metricCardStyle('linear-gradient(135deg, #10b981 0%, #059669 100%)', 'rgba(16, 185, 129, 0.25)')}>
                    <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
                      <Box>
                        <Box sx={{ display: 'inline-flex', p: 1.5, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', mb: 3 }}>
                          <MedicalInformationIcon sx={{ color: 'white' }} />
                        </Box>
                        <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: '-1px' }}>{stats.totalMedicalRecords}</Typography>
                        <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>Total Medical Records</Typography>
                      </Box>
                      <Box sx={{ opacity: 0.15, transform: 'scale(1.5) translateX(-20px)' }}>
                        <MedicalInformationIcon sx={{ fontSize: 120 }} />
                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            </Box>
          </Grid>
          
          <Grid item xs={12} lg={4}>
            <Box sx={{ height: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fef2f2', color: '#ef4444' }}>
                  <MonitorHeartIcon />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  Data Throughput Today
                </Typography>
              </Box>
              <Paper sx={{ 
                p: 4, 
                borderRadius: '28px', 
                background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                border: '1px solid #e2e8f0', 
                boxShadow: '0 20px 40px rgba(0,0,0,0.03)', 
                height: 'calc(100% - 64px)', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: 3 
              }}>
                <Box sx={{ 
                  p: 3, 
                  borderRadius: '20px', 
                  bgcolor: 'white', 
                  boxShadow: '0 4px 20px rgba(16, 185, 129, 0.1)', 
                  border: '1px solid #ecfdf5',
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: 1
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ p: 1.5, borderRadius: '12px', bgcolor: '#d1fae5', color: '#059669' }}>
                        <AssignmentIcon />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>Records Today</Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: '#10b981' }}>{stats.todayMedicalRecords || 0}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ color: '#64748b', ml: 7 }}>Newly saved records today</Typography>
                </Box>

                <Box sx={{ 
                  p: 3, 
                  borderRadius: '20px', 
                  bgcolor: 'white', 
                  boxShadow: '0 4px 20px rgba(239, 68, 68, 0.1)', 
                  border: '1px solid #fef2f2',
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: 1
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ p: 1.5, borderRadius: '12px', bgcolor: '#ffe4e6', color: '#e11d48' }}>
                        <MonitorHeartIcon />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>Patient Vitals</Typography>
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: '#ef4444' }}>{stats.todayVitals || 0}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ color: '#64748b', ml: 7 }}>Vitals processed today</Typography>
                </Box>

                <Box sx={{ mt: 'auto', p: 2, borderRadius: 3, bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <ScheduleIcon sx={{ color: '#64748b' }} />
                  <Typography variant="body2" sx={{ color: '#475569', fontWeight: 500 }}>Last fetched: {new Date().toLocaleTimeString()}</Typography>
                </Box>
              </Paper>
            </Box>
          </Grid>
        </Grid>

        {/* D. QUICK ACTIONS */}
        <Box sx={{ mt: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#f5f3ff', color: '#8b5cf6' }}>
              <DashboardIcon />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Quick Navigation
            </Typography>
          </Box>
          <Grid container spacing={2.5}>
            {[
              { label: 'Register User', icon: <AddIcon />, color: '#0ea5e9', path: '/admin/users', desc: 'Add new staff or patients' },
              { label: 'Manage Queue', icon: <QueueIcon />, color: '#8b5cf6', path: '/admin/queueing', desc: 'Real-time queue hub' },
              { label: 'Schedules', icon: <EventIcon />, color: '#3b82f6', path: '/admin/appointments', desc: 'View calendar appointments' },
              { label: 'Clinical Records', icon: <AssignmentIcon />, color: '#10b981', path: '/admin/medical-records', desc: 'Access medical history' },
              { label: 'Patient Vitals', icon: <MonitorHeartIcon />, color: '#ef4444', path: '/admin/vitals', desc: 'Track baseline health' }
            ].map((action, index) => (
              <Grid item xs={12} sm={6} md={2.4} key={index}>
                <Paper
                  onClick={() => navigate(action.path)}
                  sx={{
                    p: 3,
                    borderRadius: '24px',
                    bgcolor: 'white',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                    '&:hover': {
                      transform: 'translateY(-6px)',
                      boxShadow: `0 20px 30px ${action.color}15`,
                      borderColor: action.color,
                      '& .icon-box': {
                        bgcolor: action.color,
                        color: 'white',
                        transform: 'scale(1.1) rotate(5deg)',
                        boxShadow: `0 8px 16px ${action.color}40`
                      },
                      '& .arrow-icon': {
                        opacity: 1,
                        transform: 'translateX(0)'
                      }
                    }
                  }}
                >
                  <Box className="icon-box" sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '16px',
                    bgcolor: `${action.color}15`,
                    color: action.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}>
                    {React.cloneElement(action.icon as React.ReactElement, { sx: { fontSize: 28 } })}
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b', mb: 0.5 }}>
                      {action.label}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                      {action.desc}
                    </Typography>
                  </Box>
                  <Box className="arrow-icon" sx={{
                    position: 'absolute',
                    top: 20,
                    right: 20,
                    opacity: 0,
                    transform: 'translateX(-10px)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}>
                    <ArrowForwardIcon sx={{ color: action.color, fontSize: 20 }} />
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>

      </Box>
    </Box>
  );
}
