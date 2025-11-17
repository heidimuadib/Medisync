import React from 'react';
import { Paper, Box, FormControl, Select, MenuItem, InputLabel, Typography, Grid } from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import TodayIcon from '@mui/icons-material/Today';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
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

// Modern Professional Color Palette
const colorPalette = {
  primary: '#0ea5e9',      // Sky Blue - Modern, professional
  success: '#10b981',      // Emerald Green
  warning: '#f59e0b',      // Amber
  error: '#ef4444',        // Red
  info: '#3b82f6',         // Blue
  secondary: '#8b5cf6',    // Purple
  teal: '#14b8a6',         // Teal
  indigo: '#6366f1'        // Indigo
};

export default function MetricGroup({
  doctors = [], selectedDoctor = '', selectedMonth, selectedYear, onFilterChange,
  appointments, pendingAppointments, todayAppointments, thisWeekAppointments = 0, thisMonthAppointments = 0,
  appointmentsByStatus = {}, queueStats,
  trend = []
}: {
  doctors: AdminUserRow[];
  selectedDoctor: string;
  selectedMonth: number;
  selectedYear: number;
  onFilterChange: (filter: {doctorId: string, month: number, year: number}) => void;
  appointments: number;
  pendingAppointments: number;
  todayAppointments: number;
  thisWeekAppointments?: number;
  thisMonthAppointments?: number;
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
  trend?: Array<{date: string, count: number}>;
}) {
  return (
    <Box
      component={Paper}
      elevation={0}
      sx={{
        width: '100%',
        bgcolor: 'white',
        borderRadius: 4,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
        p: { xs: 2, md: 3 },
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      {/* Filter Controls */}
      <Box sx={{ 
        display: 'flex', 
        gap: 2, 
        alignItems: 'center', 
        flexWrap: 'wrap',
        p: 2,
        bgcolor: '#f8fafc',
        borderRadius: 2,
        border: '1px solid #e5e7eb'
      }}>
        <FormControl 
          size="small" 
          sx={{ 
            minWidth: 160,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: 2,
              '&:hover': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary
                }
              },
              '&.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary,
                  borderWidth: '2px'
                }
              }
            }
          }}
        >
          <InputLabel id="doctor-label" sx={{ fontWeight: 600 }}>
            {selectedDoctor ? 'Doctor' : 'All Doctors'}
          </InputLabel>
          <Select
            labelId="doctor-label"
            value={selectedDoctor || ''}
            label={selectedDoctor ? 'Doctor' : 'All Doctors'}
            onChange={(e) => {
              const newDoctorId = e.target.value as string;
              onFilterChange({ 
                doctorId: newDoctorId, 
                month: selectedMonth, 
                year: selectedYear 
              });
            }}
            displayEmpty
            MenuProps={{
              PaperProps: {
                sx: {
                  maxHeight: 300
                }
              }
            }}
          >
            <MenuItem value='' key='all-doctors'>All Doctors</MenuItem>
            {doctors.map((doc, index) => {
              const uniqueKey = doc.id || `doc-${doc.first_name}-${doc.last_name}-${index}`;
              const displayName = `${doc.first_name || ''} ${doc.last_name || ''}`.trim() || 'Unknown Doctor';
              return (
                <MenuItem key={uniqueKey} value={doc.id || ''}>
                  {displayName}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
        <FormControl 
          size="small" 
          sx={{ 
            minWidth: 160,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: 2,
              '&:hover': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary
                }
              },
              '&.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary,
                  borderWidth: '2px'
                }
              }
            }
          }}
        >
          <InputLabel id="month-label" sx={{ fontWeight: 600 }}>Month</InputLabel>
          <Select
            labelId="month-label"
            value={selectedMonth ?? new Date().getMonth()}
            label="Month"
            onChange={(e) => {
              const newMonth = Number(e.target.value);
              onFilterChange({ 
                doctorId: selectedDoctor || '', 
                month: newMonth, 
                year: selectedYear 
              });
            }}
          >
            {months.map((m, idx) => (
              <MenuItem key={`month-${m}-${idx}`} value={idx}>{m}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl 
          size="small" 
          sx={{ 
            minWidth: 120,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'white',
              borderRadius: 2,
              '&:hover': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary
                }
              },
              '&.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: colorPalette.primary,
                  borderWidth: '2px'
                }
              }
            }
          }}
        >
          <InputLabel id="year-label" sx={{ fontWeight: 600 }}>Year</InputLabel>
          <Select
            labelId="year-label"
            value={selectedYear ?? new Date().getFullYear()}
            label="Year"
            onChange={(e) => {
              const newYear = Number(e.target.value);
              onFilterChange({ 
                doctorId: selectedDoctor || '', 
                month: selectedMonth, 
                year: newYear 
              });
            }}
          >
            {getYearRange().map(y => (
              <MenuItem key={`year-${y}`} value={y}>{y}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Appointment and Queue Cards - Side by Side */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, alignItems: 'stretch' }}>
        {/* Appointments Metrics Card */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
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
              boxShadow: '0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.06)'
              }
            }}
          >
            {/* Header */}
            <Box sx={{ 
              p: 3, 
              background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
              borderBottom: '1px solid #e5e7eb',
              flexShrink: 0
            }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 700, 
                color: '#0f172a',
                fontSize: '1.125rem',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                letterSpacing: '-0.01em'
              }}>
                <Box sx={{
                  bgcolor: `${colorPalette.primary}15`,
                  borderRadius: 2,
                  p: 0.75,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <EventIcon sx={{ color: colorPalette.primary, fontSize: 20 }} />
                </Box>
                Appointments Overview
              </Typography>
            </Box>

            {/* Metrics Grid */}
            <Box sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Total Booked"
                    value={appointments}
                    subtitle="appointments"
                    color={colorPalette.primary}
                    icon={<EventIcon />}
                    graphData={trend.map(t => t.count)}
                    cardHeight={140}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Completed"
                    value={appointmentsByStatus['COMPLETED'] ?? 0}
                    subtitle="completed"
                    color={colorPalette.success}
                    icon={<CheckCircleIcon />}
                    graphData={[appointmentsByStatus['COMPLETED'] ?? 0]}
                    cardHeight={140}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="Today"
                    value={todayAppointments}
                    subtitle="today's appointments"
                    color={colorPalette.info}
                    icon={<TodayIcon />}
                    graphData={[todayAppointments]}
                    cardHeight={140}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <GlassyKPI
                    title="This Week"
                    value={thisWeekAppointments}
                    subtitle="weekly appointments"
                    color={colorPalette.secondary}
                    icon={<CalendarMonthIcon />}
                    graphData={[thisWeekAppointments]}
                    cardHeight={140}
                  />
                </Grid>
                <Grid item xs={12}>
                  <GlassyKPI
                    title="Cancelled"
                    value={appointmentsByStatus['CANCELLED'] ?? 0}
                    subtitle="cancelled appointments"
                    color={colorPalette.error}
                    icon={<CancelIcon />}
                    graphData={[appointmentsByStatus['CANCELLED'] ?? 0]}
                    cardHeight={140}
                  />
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Box>

        {/* Queue Statistics Card */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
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
              boxShadow: '0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.06)'
              }
            }}
          >
            {/* Header */}
            <Box sx={{ 
              p: 3, 
              background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)',
              borderBottom: '1px solid #e5e7eb',
              flexShrink: 0
            }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 700, 
                color: '#0f172a',
                fontSize: '1.125rem',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                letterSpacing: '-0.01em'
              }}>
                <Box sx={{
                  bgcolor: `${colorPalette.warning}15`,
                  borderRadius: 2,
                  p: 0.75,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <ScheduleIcon sx={{ color: colorPalette.warning, fontSize: 20 }} />
                </Box>
                Queue Overview
              </Typography>
            </Box>

            {/* Queue Stats Section */}
            <Box sx={{ 
              p: 3, 
              flex: 1,
              background: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center'
            }}>
              {/* Queue Stats Grid - Matching appointments grid height */}
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(2, 1fr)', 
                gap: 2.5,
                flex: 1
              }}>
                {/* 1. Joined Queue */}
                <Box sx={{ 
                  p: 3, 
                  bgcolor: '#eff6ff', 
                  borderRadius: 3, 
                  border: `1.5px solid ${colorPalette.info}25`,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 140,
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: `linear-gradient(90deg, ${colorPalette.info} 0%, ${colorPalette.info}80 100%)`,
                    opacity: 0.6
                  },
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: `0 8px 20px ${colorPalette.info}25, 0 2px 8px ${colorPalette.info}15`,
                    borderColor: `${colorPalette.info}40`
                  }
                }}>
                  <Box>
                    <Typography variant="h4" sx={{ 
                      fontWeight: 800, 
                      color: colorPalette.info,
                      fontSize: '2rem',
                      mb: 0.75,
                      lineHeight: 1.1,
                      letterSpacing: '-0.02em'
                    }}>
                      {queueStats?.joinedQueue || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      mb: 0.5,
                      letterSpacing: '0.01em'
                    }}>
                      Joined Queue
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Patients who joined this month
                  </Typography>
                </Box>
                
                {/* 2. Served / Completed */}
                <Box sx={{ 
                  p: 3, 
                  bgcolor: '#f0fdf4', 
                  borderRadius: 3, 
                  border: `1.5px solid ${colorPalette.success}25`,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 140,
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: `linear-gradient(90deg, ${colorPalette.success} 0%, ${colorPalette.success}80 100%)`,
                    opacity: 0.6
                  },
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: `0 8px 20px ${colorPalette.success}25, 0 2px 8px ${colorPalette.success}15`,
                    borderColor: `${colorPalette.success}40`
                  }
                }}>
                  <Box>
                    <Typography variant="h4" sx={{ 
                      fontWeight: 800, 
                      color: colorPalette.success,
                      fontSize: '2rem',
                      mb: 0.75,
                      lineHeight: 1.1,
                      letterSpacing: '-0.02em'
                    }}>
                      {queueStats?.servedPatients || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      mb: 0.5,
                      letterSpacing: '0.01em'
                    }}>
                      Served / Completed
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Successfully served
                  </Typography>
                </Box>
                
                {/* 3. No-Shows / Did Not Proceed (DNP) */}
                <Box sx={{ 
                  p: 3, 
                  bgcolor: '#fef2f2', 
                  borderRadius: 3, 
                  border: `1.5px solid ${colorPalette.error}25`,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 140,
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: `linear-gradient(90deg, ${colorPalette.error} 0%, ${colorPalette.error}80 100%)`,
                    opacity: 0.6
                  },
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: `0 8px 20px ${colorPalette.error}25, 0 2px 8px ${colorPalette.error}15`,
                    borderColor: `${colorPalette.error}40`
                  }
                }}>
                  <Box>
                    <Typography variant="h4" sx={{ 
                      fontWeight: 800, 
                      color: colorPalette.error,
                      fontSize: '2rem',
                      mb: 0.75,
                      lineHeight: 1.1,
                      letterSpacing: '-0.02em'
                    }}>
                      {queueStats?.noShows || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      mb: 0.5,
                      letterSpacing: '0.01em'
                    }}>
                      No-Shows / DNP
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Did not proceed
                  </Typography>
                </Box>
                
                {/* 4. Avg. Waiting Time */}
                <Box sx={{ 
                  p: 3, 
                  bgcolor: '#fffbeb', 
                  borderRadius: 3, 
                  border: `1.5px solid ${colorPalette.warning}25`,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 140,
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '3px',
                    background: `linear-gradient(90deg, ${colorPalette.warning} 0%, ${colorPalette.warning}80 100%)`,
                    opacity: 0.6
                  },
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: `0 8px 20px ${colorPalette.warning}25, 0 2px 8px ${colorPalette.warning}15`,
                    borderColor: `${colorPalette.warning}40`
                  }
                }}>
                  <Box>
                    <Typography variant="h4" sx={{ 
                      fontWeight: 800, 
                      color: colorPalette.warning,
                      fontSize: '2rem',
                      mb: 0.75,
                      lineHeight: 1.1,
                      letterSpacing: '-0.02em'
                    }}>
                      {queueStats?.avgWaitingTime || 0} <Box component="span" sx={{ fontSize: '1.25rem', fontWeight: 600 }}>min</Box>
                    </Typography>
                    <Typography variant="body2" sx={{ 
                      color: '#475569', 
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      mb: 0.5,
                      letterSpacing: '0.01em'
                    }}>
                      Avg. Waiting Time
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ 
                    color: '#64748b', 
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Monthly average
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
