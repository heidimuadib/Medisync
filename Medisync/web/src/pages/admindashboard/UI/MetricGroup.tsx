import React from 'react';
import { Paper, Box, FormControl, Select, MenuItem, InputLabel, Chip, Typography, Grid } from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import MetricCard from './MetricCard';
import GlassyKPI from './GlassyKPI';
import { AdminUserRow } from '../logic/useAdminDashboard';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
];
const getYearRange = () => {
  const now = new Date().getFullYear();
  return [now-2, now-1, now, now+1];
};

const statusMap = [
  { key: 'PENDING', label: 'Pending', color: 'default' },
  { key: 'APPROVED', label: 'Approved', color: 'primary' },
  { key: 'REJECTED', label: 'Rejected', color: 'error' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'warning' },
  { key: 'NO_SHOW', label: 'No Show', color: 'secondary' },
  { key: 'COMPLETED', label: 'Completed', color: 'success' }
];

export default function MetricGroup({
  doctors = [], selectedDoctor = '', selectedMonth, selectedYear, onFilterChange,
  appointments, pendingAppointments, todayAppointments, appointmentsByStatus = {}, queueStats,
  approvalRate, avgLeadTime, trend = []
}: {
  doctors: AdminUserRow[];
  selectedDoctor: string;
  selectedMonth: number;
  selectedYear: number;
  onFilterChange: (filter: {doctorId: string, month: number, year: number}) => void;
  appointments: number;
  pendingAppointments: number;
  todayAppointments: number;
  appointmentsByStatus?: Record<string, number>;
  queueStats?: {
    servedPatients: number;
    cancelled: number;
    avgWaitingTime: number;
    peakQueueDay: {
      date: string;
      count: number;
    } | null;
  };
  approvalRate?: number | null;
  avgLeadTime?: number | null;
  trend?: Array<{date: string, count: number}>;
}) {
  return (
    <Box
      component={Paper}
      elevation={4}
      sx={{
        minHeight: 220,
        maxWidth: 900,
        width: '100%',
        mx: 'auto',
        bgcolor: 'white',
        borderRadius: 4,
        boxShadow: 4,
        p: { xs: 2, md: 4 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 2,
      }}
    >
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="doctor-label">Doctor</InputLabel>
          <Select
            labelId="doctor-label"
            value={selectedDoctor}
            label="Doctor"
            onChange={e => onFilterChange({ doctorId: e.target.value, month: selectedMonth, year: selectedYear })}
          >
            <MenuItem value='' key='all'>All Doctors</MenuItem>
            {doctors.map(doc => (
              <MenuItem key={doc.id || `doc-${doc.first_name}-${doc.last_name}`} value={doc.id}>{doc.first_name} {doc.last_name || ''}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <Select
            value={selectedMonth}
            onChange={e => onFilterChange({ doctorId: selectedDoctor, month: Number(e.target.value), year: selectedYear })}
          >
            {months.map((m, idx) => (
              <MenuItem key={`month-${m}-${idx}`} value={idx}>{m}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 100 }}>
          <Select
            value={selectedYear}
            onChange={e => onFilterChange({ doctorId: selectedDoctor, month: selectedMonth, year: Number(e.target.value) })}
          >
            {getYearRange().map(y => (
              <MenuItem key={`year-${y}`} value={y}>{y}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Appointment and Queue Cards - Side by Side */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: 'stretch', gap: 3 }}>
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
                background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
              }
            }}
          >
            {/* GlassyKPI Cards Inside Appointment Card */}
            <Box sx={{ 
              p: 3,
              flex: 1,
              background: '#ffffff'
            }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Total Booked"
                    value={appointments}
                    subtitle="appointments"
                    color="#3b82f6"
                    icon={<EventIcon />}
                    graphData={trend.map(t => t.count)}
                    cardHeight={120}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Completed"
                    value={appointmentsByStatus['COMPLETED'] ?? 0}
                    subtitle="completed"
                    color="#10b981"
                    icon={<CheckCircleIcon />}
                    graphData={[appointmentsByStatus['COMPLETED'] ?? 0]}
                    cardHeight={120}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Cancelled"
                    value={appointmentsByStatus['CANCELLED'] ?? 0}
                    subtitle="cancelled"
                    color="#ef4444"
                    icon={<CancelIcon />}
                    graphData={[appointmentsByStatus['CANCELLED'] ?? 0]}
                    cardHeight={120}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Approval Rate"
                    value={approvalRate ? `${approvalRate.toFixed(1)}%` : 'N/A'}
                    subtitle="approval rate"
                    color="#8b5cf6"
                    icon={<TrendingUpIcon />}
                    graphData={[approvalRate ?? 0]}
                    cardHeight={120}
                  />
                </Grid>
                <Grid item xs={12}>
                  <GlassyKPI
                    title="Avg Lead Time"
                    value={avgLeadTime ? `${avgLeadTime.toFixed(1)} days` : 'N/A'}
                    subtitle="average lead time"
                    color="#f59e0b"
                    icon={<AccessTimeIcon />}
                    graphData={[avgLeadTime ?? 0]}
                    cardHeight={120}
                  />
                </Grid>
              </Grid>
            </Box>
          </Box>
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
                background: 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)',
              }
            }}
          >
            {/* Header Section */}
            <Box sx={{ 
              p: 3, 
              pb: 2,
              background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)',
              borderBottom: '1px solid #f1f5f9'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box sx={{ 
                  bgcolor: '#f59e0b', 
                  color: 'white', 
                  p: 1.5, 
                  borderRadius: 3, 
                  mr: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                  width: 48,
                  height: 48
                }}>
                  <ScheduleIcon sx={{ fontSize: 24 }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h3" sx={{ 
                    fontWeight: 800, 
                    color: '#0f172a', 
                    mb: 0.5,
                    fontSize: '2.5rem',
                    lineHeight: 1
                  }}>
                    {pendingAppointments}
                  </Typography>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 600, 
                    color: '#334155', 
                    mb: 0.5,
                    fontSize: '1.1rem'
                  }}>
                    Queue
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* Queue Stats Section */}
            <Box sx={{ 
              p: 3, 
              pt: 2,
              flex: 1,
              background: '#ffffff'
            }}>
              <Typography variant="subtitle2" sx={{ 
                color: '#64748b', 
                fontWeight: 600, 
                mb: 2,
                fontSize: '0.875rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                Queue Statistics
              </Typography>
              
              {/* Queue Stats Grid */}
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(2, 1fr)', 
                gap: 1.5 
              }}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: '#f8fafc', 
                  borderRadius: 2, 
                  border: '1px solid #e2e8f0',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#f1f5f9',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.5rem',
                    mb: 0.5
                  }}>
                    {queueStats?.servedPatients || 0}
                  </Typography>
                  <Typography variant="body2" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    mb: 0.5
                  }}>
                    Served Patients
                  </Typography>
                  <Typography variant="caption" sx={{ 
                    color: '#94a3b8', 
                    fontSize: '0.65rem'
                  }}>
                    This month
                  </Typography>
                </Box>
                
                <Box sx={{ 
                  p: 2, 
                  bgcolor: '#fef2f2', 
                  borderRadius: 2, 
                  border: '1px solid #fecaca',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#fef7f7',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.5rem',
                    mb: 0.5
                  }}>
                    {queueStats?.cancelled || 0}
                  </Typography>
                  <Typography variant="body2" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    mb: 0.5
                  }}>
                    Cancelled
                  </Typography>
                  <Typography variant="caption" sx={{ 
                    color: '#94a3b8', 
                    fontSize: '0.65rem'
                  }}>
                    Dropped out
                  </Typography>
                </Box>
                
                <Box sx={{ 
                  p: 2, 
                  bgcolor: '#fef3c7', 
                  borderRadius: 2, 
                  border: '1px solid #fbbf24',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#fef7cd',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.5rem',
                    mb: 0.5
                  }}>
                    {queueStats?.avgWaitingTime || 0} min
                  </Typography>
                  <Typography variant="body2" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    mb: 0.5
                  }}>
                    Avg. Waiting Time
                  </Typography>
                  <Typography variant="caption" sx={{ 
                    color: '#94a3b8', 
                    fontSize: '0.65rem'
                  }}>
                    Monthly average
                  </Typography>
                </Box>
                
                <Box sx={{ 
                  p: 2, 
                  bgcolor: '#f3e8ff', 
                  borderRadius: 2, 
                  border: '1px solid #c4b5fd',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#faf5ff',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }
                }}>
                  <Typography variant="h6" sx={{ 
                    fontWeight: 700, 
                    color: '#0f172a',
                    fontSize: '1.25rem',
                    mb: 0.5
                  }}>
                    {queueStats?.peakQueueDay ? new Date(queueStats.peakQueueDay.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}
                  </Typography>
                  <Typography variant="body2" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    mb: 0.5
                  }}>
                    Peak Queue Day
                  </Typography>
                  <Typography variant="caption" sx={{ 
                    color: '#94a3b8', 
                    fontSize: '0.65rem'
                  }}>
                    {queueStats?.peakQueueDay ? `${queueStats.peakQueueDay.count} patients` : 'No data'}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
