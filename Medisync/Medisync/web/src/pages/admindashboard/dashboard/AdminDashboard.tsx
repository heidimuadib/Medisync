import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Tooltip, Badge, Avatar, Button, LinearProgress, Grid, Paper, IconButton, Tabs, Tab } from '@mui/material';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import QueueIcon from '@mui/icons-material/Queue';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useAuth } from '../../../context/AuthContext';
import { useAdminDashboard, AdminUserRow } from '../logic/useAdminDashboard';
import TrendsAnalytics from '../UI/TrendsAnalytics';
import { useAdminQueue } from '../../adminsharedqueueingandappointment/hooks/useAdminQueue';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';
import { useAdminAppointments } from '../../adminappointments/logic/useAdminAppointments';
import QueueList from '../../adminqueueing/QueueList';
import AppointmentList from '../../adminappointments/UI/AppointmentList';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = React.useState(() => {
    // Default to current month/year to show recent data
    const now = new Date();
    return { doctorId: '', month: now.getMonth(), year: now.getFullYear() }; // Current month (0-based month)
  });
  const [userFilter, setUserFilter] = React.useState({ gender: '' });
  const { stats, recentUsers, allDoctors, loading } = useAdminDashboard(filter, userFilter);
  const [activeTab, setActiveTab] = React.useState(0);

  // Helper function to format date for queue chart
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateString;
    }
  };

  // Transform queue trend data for the chart
  const transformedQueueTrend = React.useMemo(() => {
    if (!stats.queueTrend || stats.queueTrend.length === 0) {
      return [];
    }
    return stats.queueTrend.map((item: any) => ({
      date: formatDate(item.date),
      Joined: item.joined,
      Served: item.served
    }));
  }, [stats.queueTrend]);

  // Custom Tooltip for Charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <Box sx={{
          bgcolor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          p: 1.5,
          borderRadius: 3,
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          border: '1px solid rgba(255,255,255,0.5)'
        }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, color: '#1e293b' }}>{label}</Typography>
          {payload.map((entry: any, index: number) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: entry.color }} />
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                {entry.name}: <span style={{ color: '#1e293b' }}>{entry.value}</span>
              </Typography>
            </Box>
          ))}
        </Box>
      );
    }
    return null;
  };

  // Queue Activity Chart Component
  const QueueActivityChart = ({ queueTrend }: { queueTrend: Array<{ date: string; joined: number; served: number }> }) => {
    const transformed = React.useMemo(() => {
      return queueTrend.map((item) => ({
        date: formatDate(item.date),
        Joined: item.joined,
        Served: item.served
      }));
    }, [queueTrend]);

    return (
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={transformed} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorJoined" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorServed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
            dy={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
          />
          <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }} />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
          <Area type="monotone" dataKey="Joined" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorJoined)" />
          <Area type="monotone" dataKey="Served" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorServed)" />
        </AreaChart>
      </ResponsiveContainer>
    );
  };

  // Queue data
  const { doctors: queueDoctors } = useAdminDoctors();
  const { queue: queueData, isLoading: loadingQueue } = useAdminQueue({});
  const transformedQueue = React.useMemo(() => {
    return queueData.map((entry) => ({
      id: entry.id,
      queueNo: entry.queueNumber,
      patientName: `${entry.patient.firstName} ${entry.patient.lastName}`.trim(),
      type: entry.patient.relationshipToUser === "SELF" ? "SELF" : "DEPENDENT",
      status: entry.status,
      doctorId: entry.doctor.id,
      doctorName: `${entry.doctor.firstName} ${entry.doctor.lastName}`.trim(),
      arrivalTime: entry.checkInTime ? new Date(entry.checkInTime).toLocaleString() : entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "N/A",
      wasArrivedBeforeSkip: entry.wasArrivedBeforeSkip,
    })).sort((a, b) => a.queueNo - b.queueNo);
  }, [queueData]);

  // Queue stats
  const queueStats = React.useMemo(() => {
    const waiting = transformedQueue.filter(q => q.status === 'WAITING').length;
    const inProgress = transformedQueue.filter(q => q.status === 'SERVING' || q.status === 'CALLING').length;
    const completed = transformedQueue.filter(q => q.status === 'DONE').length;
    const total = transformedQueue.length;
    return { total, waiting, inProgress, completed };
  }, [transformedQueue]);

  // Appointments data
  const {
    appointments,
    loadingAppointments,
    selectedDate,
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

  // Appointment stats
  const appointmentStats = React.useMemo(() => {
    const scheduled = appointments.filter((a: any) => a.status === 'SCHEDULED').length;
    const completed = appointments.filter((a: any) => a.status === 'COMPLETED').length;
    const cancelled = appointments.filter((a: any) => a.status === 'CANCELLED').length;
    const total = appointments.length;
    return { total, scheduled, completed, cancelled, today: todayAppointments.length };
  }, [appointments, todayAppointments]);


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
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      minHeight: '100vh',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflowY: 'auto',
      overflowX: 'hidden',
      '&::-webkit-scrollbar': { display: 'none' },
      scrollbarWidth: 'none',
      msOverflowStyle: 'none'
    }}>
      {/* Fixed Floating Header Container */}
      <Box sx={{
        position: 'sticky',
        top: 24,
        zIndex: 1000,
        mx: 3,
        mt: 3,
        mb: 2,
        alignSelf: 'stretch',
        flexShrink: 0
      }}>
        <Box sx={{
          bgcolor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(20px)',
          borderRadius: '24px',
          boxShadow: '0 4px 24px -1px rgba(0, 0, 0, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          p: 3,
          transition: 'all 0.3s ease',
        }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h4" sx={{
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 0.5,
                  letterSpacing: '-0.02em'
                }}>
                  Welcome back, Superadmin!
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                  Here's what's happening in your hospital today.
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <IconButton sx={{
                  bgcolor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  border: '1px solid #e2e8f0',
                  '&:hover': { bgcolor: '#f8fafc' }
                }}>
                  <NotificationsIcon sx={{ color: '#64748b' }} />
                </IconButton>
                <Box sx={{
                  bgcolor: 'white',
                  px: 2,
                  py: 0.5,
                  borderRadius: '20px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981', boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.2)' }} />
                  <Typography variant="caption" sx={{ fontWeight: 600, color: '#475569' }}>System Online</Typography>
                </Box>
              </Box>
            </Box>

            {/* Tabs for Dashboard Views */}
            <Box sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.6)', mt: 1 }}>
              <Tabs
                value={activeTab}
                onChange={(e, newValue) => setActiveTab(newValue)}
                sx={{
                  minHeight: 48,
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    minHeight: 48,
                    color: '#94a3b8',
                    transition: 'all 0.2s',
                    px: 3,
                    '&:hover': { color: '#64748b' },
                    '&.Mui-selected': {
                      color: '#3b82f6',
                    }
                  },
                  '& .MuiTabs-indicator': {
                    height: 3,
                    borderRadius: '3px 3px 0 0',
                    background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                    boxShadow: '0 -2px 8px rgba(59, 130, 246, 0.4)'
                  }
                }}
              >
                <Tab icon={<DashboardIcon sx={{ fontSize: 18, mb: 0 }} />} iconPosition="start" label="Overview" disableRipple />
                <Tab icon={<QueueIcon sx={{ fontSize: 18, mb: 0 }} />} iconPosition="start" label="Queueing" disableRipple />
                <Tab icon={<EventIcon sx={{ fontSize: 18, mb: 0 }} />} iconPosition="start" label="Appointments" disableRipple />
              </Tabs>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Tab Content - Different Stats and Analytics for Each Tab */}
      <Box sx={{ px: 3, pb: 3 }}>
        {activeTab === 0 && (
          /* Overview Tab - General Dashboard Stats */
          <Box>
            {/* Key Metric Cards */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              {[
                {
                  title: 'Total Users',
                  value: stats.totalUsers,
                  subtitle: 'All registered users',
                  icon: <PeopleIcon sx={{ fontSize: 28, color: 'white' }} />,
                  gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  shadow: '0 8px 32px rgba(59, 130, 246, 0.3)'
                },
                {
                  title: 'Total Appointments',
                  value: stats.totalAppointments,
                  subtitle: 'All time appointments',
                  icon: <EventIcon sx={{ fontSize: 28, color: 'white' }} />,
                  gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  shadow: '0 8px 32px rgba(139, 92, 246, 0.3)'
                },
                {
                  title: 'Total Doctors',
                  value: stats.totalDoctors,
                  subtitle: 'Active doctors',
                  icon: <MonitorHeartIcon sx={{ fontSize: 28, color: 'white' }} />,
                  gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  shadow: '0 8px 32px rgba(16, 185, 129, 0.3)'
                }
              ].map((card, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <Paper
                    sx={{
                      p: 3,
                      borderRadius: '24px',
                      background: card.gradient,
                      color: 'white',
                      boxShadow: card.shadow,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      '&:hover': {
                        transform: 'translateY(-5px) scale(1.02)',
                        boxShadow: `0 20px 40px ${card.shadow.split(' ').slice(3).join(' ').replace('0.3', '0.4')}`
                      }
                    }}
                  >
                    <Box sx={{ position: 'relative', zIndex: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                        <Box sx={{
                          p: 1.5,
                          borderRadius: '16px',
                          bgcolor: 'rgba(255,255,255,0.2)',
                          backdropFilter: 'blur(10px)',
                          display: 'flex'
                        }}>
                          {card.icon}
                        </Box>
                        <Box sx={{
                          px: 1.5,
                          py: 0.5,
                          borderRadius: '20px',
                          bgcolor: 'rgba(255,255,255,0.1)',
                          border: '1px solid rgba(255,255,255,0.2)'
                        }}>
                          <Typography variant="caption" sx={{ fontWeight: 600, letterSpacing: '0.5px' }}>
                            +2.5%
                          </Typography>
                        </Box>
                      </Box>
                      <Typography variant="h3" sx={{ fontWeight: 800, mb: 0.5, letterSpacing: '-1px' }}>
                        {card.value}
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>
                        {card.title}
                      </Typography>
                    </Box>
                    {/* Decorative Circles */}
                    <Box sx={{
                      position: 'absolute',
                      top: -20,
                      right: -20,
                      width: 100,
                      height: 100,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
                    }} />
                    <Box sx={{
                      position: 'absolute',
                      bottom: -40,
                      left: -20,
                      width: 150,
                      height: 150,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%)',
                    }} />
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {/* Main Content - Different Layout for Overview */}
            <Grid container spacing={3} sx={{ mt: 2 }}>
              {/* Total Users Card - Different Style */}
              <Grid item xs={12} md={6}>
                <Paper
                  sx={{
                    p: 4,
                    borderRadius: '24px',
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                    color: 'white',
                    boxShadow: '0 20px 50px rgba(15, 23, 42, 0.3)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.1)'
                  }}
                >
                  <Box sx={{ position: 'relative', zIndex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 4 }}>
                      <Box sx={{
                        bgcolor: '#3b82f6',
                        borderRadius: '16px',
                        p: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 10px 30px rgba(59, 130, 246, 0.4)'
                      }}>
                        <PeopleIcon sx={{ fontSize: 40, color: 'white' }} />
                      </Box>
                      <Box>
                        <Typography variant="h3" sx={{ fontWeight: 800, mb: 0.5 }}>
                          {stats.totalUsers}
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 600, color: '#94a3b8' }}>
                          Total Registered Users
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                      <Box sx={{
                        p: 2.5,
                        bgcolor: 'rgba(255,255,255,0.05)',
                        borderRadius: '16px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        backdropFilter: 'blur(10px)',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-2px)', bgcolor: 'rgba(255,255,255,0.08)' }
                      }}>
                        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1, fontWeight: 500 }}>
                          Doctors
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#3b82f6' }}>
                          {stats.totalDoctors}
                        </Typography>
                      </Box>
                      <Box sx={{
                        p: 2.5,
                        bgcolor: 'rgba(255,255,255,0.05)',
                        borderRadius: '16px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        backdropFilter: 'blur(10px)',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-2px)', bgcolor: 'rgba(255,255,255,0.08)' }
                      }}>
                        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1, fontWeight: 500 }}>
                          Patients
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#06b6d4' }}>
                          {stats.totalPatients}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  {/* Background decoration */}
                  <Box sx={{
                    position: 'absolute',
                    right: -50,
                    bottom: -50,
                    opacity: 0.05,
                    transform: 'rotate(-15deg)'
                  }}>
                    <PeopleIcon sx={{ fontSize: 300 }} />
                  </Box>
                </Paper>
              </Grid>

              {/* Quick Stats - Different Layout */}
              <Grid item xs={12} md={6}>
                <Paper
                  sx={{
                    p: 4,
                    borderRadius: '24px',
                    bgcolor: 'white',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 4, height: 24, bgcolor: '#3b82f6', borderRadius: 1 }} />
                    System Overview
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 3,
                      bgcolor: '#f8fafc',
                      borderRadius: '16px',
                      border: '1px solid #f1f5f9',
                      transition: 'all 0.2s',
                      '&:hover': { bgcolor: '#f1f5f9', transform: 'scale(1.01)' }
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ p: 1.5, bgcolor: '#eff6ff', borderRadius: '12px', color: '#3b82f6' }}>
                          <EventIcon />
                        </Box>
                        <Box>
                          <Typography variant="body1" sx={{ fontWeight: 600, color: '#475569' }}>
                            Total Appointments
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#94a3b8' }}>Lifetime record</Typography>
                        </Box>
                      </Box>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#1e293b' }}>
                        {stats.totalAppointments}
                      </Typography>
                    </Box>
                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 3,
                      bgcolor: '#f8fafc',
                      borderRadius: '16px',
                      border: '1px solid #f1f5f9',
                      transition: 'all 0.2s',
                      '&:hover': { bgcolor: '#f1f5f9', transform: 'scale(1.01)' }
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ p: 1.5, bgcolor: '#f5f3ff', borderRadius: '12px', color: '#8b5cf6' }}>
                          <QueueIcon />
                        </Box>
                        <Box>
                          <Typography variant="body1" sx={{ fontWeight: 600, color: '#475569' }}>
                            Queue Stats
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#94a3b8' }}>Served patients</Typography>
                        </Box>
                      </Box>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#1e293b' }}>
                        {stats.queueStats?.servedPatients || 0}
                      </Typography>
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
            {/* Quick Actions Row */}
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <DashboardIcon sx={{ color: '#3b82f6' }} />
                Quick Actions
              </Typography>
              <Grid container spacing={2}>
                {[
                  { label: 'Add User', icon: <AddIcon />, color: '#0ea5e9', path: '/admin/users', desc: 'Register a new user' },
                  { label: 'Medical Records', icon: <AssignmentIcon />, color: '#3b82f6', path: '/admin/medical-records', desc: 'View patient records' },
                  { label: 'Vitals', icon: <MonitorHeartIcon />, color: '#10b981', path: '/admin/vitals', desc: 'Check patient vitals' },
                  { label: 'Queue Management', icon: <QueueIcon />, color: '#8b5cf6', path: '/admin/queueing', desc: 'Manage patient queue' }
                ].map((action, index) => (
                  <Grid item xs={12} sm={6} md={3} key={index}>
                    <Paper
                      onClick={() => navigate(action.path)}
                      sx={{
                        p: 2.5,
                        borderRadius: '20px',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1.5,
                        position: 'relative',
                        overflow: 'hidden',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: `0 12px 24px ${action.color}20`,
                          borderColor: action.color,
                          '& .icon-box': {
                            bgcolor: action.color,
                            color: 'white',
                            transform: 'scale(1.1) rotate(5deg)'
                          }
                        }
                      }}
                    >
                      <Box className="icon-box" sx={{
                        width: 48,
                        height: 48,
                        borderRadius: '14px',
                        bgcolor: `${action.color}15`,
                        color: action.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease'
                      }}>
                        {React.cloneElement(action.icon as React.ReactElement, { fontSize: 'medium' })}
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                          {action.label}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                          {action.desc}
                        </Typography>
                      </Box>
                      <Box sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        opacity: 0,
                        transform: 'translateX(-10px)',
                        transition: 'all 0.2s',
                        '.MuiPaper-root:hover &': { opacity: 1, transform: 'translateX(0)' }
                      }}>
                        <ArrowForwardIcon sx={{ color: action.color, fontSize: 20 }} />
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        )}

        {activeTab === 1 && (
          /* Queueing Tab - Queue Stats and Analytics */
          <Box>
            {/* Queue Metric Cards */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Paper
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)',
                    color: 'white',
                    boxShadow: '0 8px 32px rgba(14, 165, 233, 0.4), 0 4px 16px rgba(14, 165, 233, 0.2)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                      pointerEvents: 'none'
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(14, 165, 233, 0.5), 0 6px 20px rgba(14, 165, 233, 0.3)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, position: 'relative', zIndex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}>
                        Total in Queue
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem', letterSpacing: '-0.02em' }}>
                        {queueStats.total}
                      </Typography>
                      <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                        All queue entries
                      </Typography>
                    </Box>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 2,
                      p: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }}>
                      <QueueIcon sx={{ fontSize: 32 }} />
                    </Box>
                  </Box>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                    color: 'white',
                    boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                      pointerEvents: 'none'
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(245, 158, 11, 0.5), 0 6px 20px rgba(245, 158, 11, 0.3)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, position: 'relative', zIndex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}>
                        Waiting
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem', letterSpacing: '-0.02em' }}>
                        {queueStats.waiting}
                      </Typography>
                      <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                        Patients waiting
                      </Typography>
                    </Box>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 2,
                      p: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }}>
                      <ScheduleIcon sx={{ fontSize: 32 }} />
                    </Box>
                  </Box>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 50%, #0f766e 100%)',
                    color: 'white',
                    boxShadow: '0 8px 32px rgba(20, 184, 166, 0.4), 0 4px 16px rgba(20, 184, 166, 0.2)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                      pointerEvents: 'none'
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(20, 184, 166, 0.5), 0 6px 20px rgba(20, 184, 166, 0.3)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, position: 'relative', zIndex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}>
                        In Progress
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem', letterSpacing: '-0.02em' }}>
                        {queueStats.inProgress}
                      </Typography>
                      <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                        Currently serving
                      </Typography>
                    </Box>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 2,
                      p: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }}>
                      <PeopleIcon sx={{ fontSize: 32 }} />
                    </Box>
                  </Box>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper
                  sx={{
                    p: 3,
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)',
                    color: 'white',
                    boxShadow: '0 8px 32px rgba(16, 185, 129, 0.4), 0 4px 16px rgba(16, 185, 129, 0.2)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                      pointerEvents: 'none'
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(16, 185, 129, 0.5), 0 6px 20px rgba(16, 185, 129, 0.3)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, position: 'relative', zIndex: 1 }}>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}>
                        Completed
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, fontSize: '2rem', letterSpacing: '-0.02em' }}>
                        {queueStats.completed}
                      </Typography>
                      <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '0.75rem' }}>
                        Served patients
                      </Typography>
                    </Box>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 2,
                      p: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }}>
                      <CheckCircleIcon sx={{ fontSize: 32 }} />
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            </Grid>

            {/* Queue Analytics */}
            {stats.queueStats && (
              <Paper sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#1e293b' }}>
                  Queue Analytics
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={4}>
                    <Box sx={{ p: 2, bgcolor: '#f0f9ff', borderRadius: 2 }}>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>
                        Average Waiting Time
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#3b82f6' }}>
                        {stats.queueStats.avgWaitingTime ? `${Math.round(stats.queueStats.avgWaitingTime)} min` : 'N/A'}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Box sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 2 }}>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>
                        Served Patients
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#10b981' }}>
                        {stats.queueStats.servedPatients || 0}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Box sx={{ p: 2, bgcolor: '#fef3c7', borderRadius: 2 }}>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>
                        No Shows
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#f59e0b' }}>
                        {stats.queueStats.noShows || 0}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Paper>
            )}

            {/* Queue Activity Chart */}
            <Paper sx={{ mb: 3, p: 3, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', bgcolor: 'white' }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#f59e0b', fontWeight: 700 }}>
                Queue Activity
              </Typography>
              {transformedQueueTrend.length > 0 ? (
                <QueueActivityChart queueTrend={stats.queueTrend || []} />
              ) : (
                <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography>No queue data available for the selected filters</Typography>
                </Box>
              )}
            </Paper>

            {/* Queue List */}
            {loadingQueue ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <LinearProgress sx={{ width: '100%' }} />
              </Box>
            ) : transformedQueue.length === 0 ? (
              <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
                <QueueIcon sx={{ fontSize: 64, color: '#94a3b8', mb: 2 }} />
                <Typography variant="h6" sx={{ color: '#64748b', fontWeight: 600, mb: 1 }}>
                  No queue entries
                </Typography>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Queue entries will appear here when patients check in
                </Typography>
              </Paper>
            ) : (
              <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
                    Current Queue
                  </Typography>
                </Box>
                <Box sx={{
                  maxHeight: 500,
                  overflow: 'auto',
                  '&::-webkit-scrollbar': { display: 'none' },
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none'
                }}>
                  <QueueList
                    queue={transformedQueue}
                    onAction={async (action, entry) => {
                      console.log('Queue action:', action, entry);
                    }}
                  />
                </Box>
              </Paper>
            )}
          </Box>
        )}

        {activeTab === 2 && (
          /* Appointments Tab - Appointment Stats and Analytics */
          <Box>
            {/* Appointment Metrics - 1 Row, 5 Cards, Smaller */}
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
                border: '1px solid #e5e7eb',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                mb: 3
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#1e293b', mb: 2 }}>
                Appointment Overview
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
                {/* Total Booked */}
                <Box sx={{
                  flex: 1,
                  minWidth: { xs: '100%', sm: 'calc(50% - 8px)', md: 'auto' },
                  p: 2,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)',
                  color: 'white',
                  boxShadow: '0 4px 16px rgba(14, 165, 233, 0.3), 0 2px 8px rgba(14, 165, 233, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                    pointerEvents: 'none'
                  },
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(14, 165, 233, 0.4), 0 3px 10px rgba(14, 165, 233, 0.3)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative', zIndex: 1 }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 1.5,
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 40,
                      height: 40,
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                    }}>
                      <EventIcon sx={{ fontSize: 20, color: 'white' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: 'white', mb: 0.25, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                        {stats.totalAppointments}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.95)', fontWeight: 600, fontSize: '0.8rem' }}>
                        Total Booked
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.7rem' }}>
                        appointments
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Completed */}
                <Box sx={{
                  flex: 1,
                  minWidth: { xs: '100%', sm: 'calc(50% - 8px)', md: 'auto' },
                  p: 2,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)',
                  color: 'white',
                  boxShadow: '0 4px 16px rgba(16, 185, 129, 0.3), 0 2px 8px rgba(16, 185, 129, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                    pointerEvents: 'none'
                  },
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(16, 185, 129, 0.4), 0 3px 10px rgba(16, 185, 129, 0.3)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative', zIndex: 1 }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 1.5,
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 40,
                      height: 40,
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                    }}>
                      <CheckCircleIcon sx={{ fontSize: 20, color: 'white' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: 'white', mb: 0.25, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                        {appointmentStats.completed}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.95)', fontWeight: 600, fontSize: '0.8rem' }}>
                        Completed
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.7rem' }}>
                        completed
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Today */}
                <Box sx={{
                  flex: 1,
                  minWidth: { xs: '100%', sm: 'calc(50% - 8px)', md: 'auto' },
                  p: 2,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)',
                  color: 'white',
                  boxShadow: '0 4px 16px rgba(59, 130, 246, 0.3), 0 2px 8px rgba(59, 130, 246, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                    pointerEvents: 'none'
                  },
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(59, 130, 246, 0.4), 0 3px 10px rgba(59, 130, 246, 0.3)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative', zIndex: 1 }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 1.5,
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 40,
                      height: 40,
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                    }}>
                      <ScheduleIcon sx={{ fontSize: 20, color: 'white' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: 'white', mb: 0.25, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                        {stats.todayAppointments}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.95)', fontWeight: 600, fontSize: '0.8rem' }}>
                        Today
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.7rem' }}>
                        today's appointments
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* This Week */}
                <Box sx={{
                  flex: 1,
                  minWidth: { xs: '100%', sm: 'calc(50% - 8px)', md: 'auto' },
                  p: 2,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 50%, #0f766e 100%)',
                  color: 'white',
                  boxShadow: '0 4px 16px rgba(20, 184, 166, 0.3), 0 2px 8px rgba(20, 184, 166, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                    pointerEvents: 'none'
                  },
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(20, 184, 166, 0.4), 0 3px 10px rgba(20, 184, 166, 0.3)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative', zIndex: 1 }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 1.5,
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 40,
                      height: 40,
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                    }}>
                      <ScheduleIcon sx={{ fontSize: 20, color: 'white' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: 'white', mb: 0.25, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                        {stats.thisWeekAppointments}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.95)', fontWeight: 600, fontSize: '0.8rem' }}>
                        This Week
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.7rem' }}>
                        weekly appointments
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Cancelled */}
                <Box sx={{
                  flex: 1,
                  minWidth: { xs: '100%', sm: 'calc(50% - 8px)', md: 'auto' },
                  p: 2,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
                  color: 'white',
                  boxShadow: '0 4px 16px rgba(239, 68, 68, 0.3), 0 2px 8px rgba(239, 68, 68, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                    pointerEvents: 'none'
                  },
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(239, 68, 68, 0.4), 0 3px 10px rgba(239, 68, 68, 0.3)'
                  }
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative', zIndex: 1 }}>
                    <Box sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.25)',
                      borderRadius: 1.5,
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: 40,
                      height: 40,
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                    }}>
                      <CancelIcon sx={{ fontSize: 20, color: 'white' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: 'white', mb: 0.25, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
                        {appointmentStats.cancelled}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.95)', fontWeight: 600, fontSize: '0.8rem' }}>
                        Cancelled
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.7rem' }}>
                        cancelled appointments
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Paper>

            {/* Trends / Analytics Section - Appointment Trends */}
            <Box sx={{ mt: 3, mb: 3 }}>
              <TrendsAnalytics
                appointmentTrend={stats.trend || []}
                appointmentsByStatus={stats.appointmentsByStatus || {}}
                queueTrend={[]}
              />
            </Box>

            {/* Appointment List */}
            {loadingAppointments ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <LinearProgress sx={{ width: '100%' }} />
              </Box>
            ) : todayAppointments.length === 0 ? (
              <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
                <EventIcon sx={{ fontSize: 64, color: '#94a3b8', mb: 2 }} />
                <Typography variant="h6" sx={{ color: '#64748b', fontWeight: 600, mb: 1 }}>
                  No appointments today
                </Typography>
                <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                  Today's appointments will appear here
                </Typography>
              </Paper>
            ) : (
              <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
                    Today's Appointments
                  </Typography>
                </Box>
                <Box sx={{
                  maxHeight: 500,
                  overflow: 'auto',
                  '&::-webkit-scrollbar': { display: 'none' },
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none'
                }}>
                  <AppointmentList
                    appointments={todayAppointments}
                    selectedDate={selectedDate}
                    loading={loadingAppointments}
                    onAppointmentClick={() => { }}
                  />
                </Box>
              </Paper>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}


