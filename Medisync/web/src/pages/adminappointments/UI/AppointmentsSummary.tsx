import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Chip,
  CircularProgress,
  Card,
  CardContent,
} from '@mui/material';
import { AppointmentStatus } from '../../../types/appointment.types';
import { format, startOfMonth } from 'date-fns';

interface AppointmentsSummaryProps {
  appointments: any[];
  loading?: boolean;
}

export default function AppointmentsSummary({
  appointments,
  loading = false,
}: AppointmentsSummaryProps) {
  // Group appointments by month and status
  const summaryData = useMemo(() => {
    const byMonth: { [key: string]: { monthLabel: string; total: number;[status: string]: any } } = {};
    const byStatus: { [status: string]: number } = {};

    appointments.forEach((appt) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return;

      const date = new Date(apptDate);
      if (isNaN(date.getTime())) return;

      const monthKey = format(startOfMonth(date), 'yyyy-MM');
      const monthLabel = format(startOfMonth(date), 'MMMM yyyy');
      const status = appt.status || AppointmentStatus.SCHEDULED;

      if (!byMonth[monthKey]) {
        byMonth[monthKey] = { monthLabel, total: 0 };
      }
      if (!byMonth[monthKey][status]) {
        byMonth[monthKey][status] = 0;
      }
      byMonth[monthKey][status]++;
      byMonth[monthKey].total++;

      if (!byStatus[status]) {
        byStatus[status] = 0;
      }
      byStatus[status]++;
    });

    // Sort months chronologically
    const sortedMonths = Object.keys(byMonth).sort((a, b) => {
      return new Date(a).getTime() - new Date(b).getTime();
    });

    return {
      byMonth: sortedMonths.map(key => ({
        key,
        ...byMonth[key],
      })),
      byStatus,
      total: appointments.length,
    };
  }, [appointments]);

  const getStatusColor = (status: AppointmentStatus | string) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
      case AppointmentStatus.APPROVED:
        return 'success';
      case AppointmentStatus.COMPLETED:
        return 'info';
      case AppointmentStatus.CANCELLED:
        return 'warning';
      case AppointmentStatus.IN_PROGRESS:
        return 'secondary';
      case AppointmentStatus.PENDING:
        return 'warning';
      case AppointmentStatus.REJECTED:
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: AppointmentStatus | string) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
        return 'Scheduled';
      case AppointmentStatus.APPROVED:
        return 'Approved';
      case AppointmentStatus.PENDING:
        return 'Pending';
      case AppointmentStatus.COMPLETED:
        return 'Completed';
      case AppointmentStatus.CANCELLED:
        return 'Cancelled';
      case AppointmentStatus.IN_PROGRESS:
        return 'In Progress';
      case AppointmentStatus.REJECTED:
        return 'Rejected';
      default:
        return status;
    }
  };

  const currentMonth = format(new Date(), 'yyyy-MM');

  if (loading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading summary...</Typography>
      </Paper>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Overall Statistics */}
      <Paper sx={{
        p: 3,
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.05)'
      }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#1e293b' }}>
          Overall Summary
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                color: 'white',
                boxShadow: '0 10px 20px rgba(37, 99, 235, 0.2)',
                transition: 'transform 0.2s',
                '&:hover': { transform: 'translateY(-4px)' }
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography variant="body2" sx={{ opacity: 0.8, mb: 1, fontWeight: 500 }}>
                  Total Appointments
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700 }}>
                  {summaryData.total}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          {Object.entries(summaryData.byStatus).map(([status, count]) => (
            <Grid item xs={12} sm={6} md={3} key={status}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  borderRadius: '20px',
                  border: '1px solid rgba(226, 232, 240, 0.8)',
                  bgcolor: 'rgba(255, 255, 255, 0.6)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 10px 20px rgba(0,0,0,0.05)',
                    bgcolor: 'rgba(255, 255, 255, 0.9)'
                  }
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" sx={{ color: '#64748b', mb: 1, fontWeight: 600 }}>
                    {getStatusLabel(status)}
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>
                    {count}
                  </Typography>
                  <Chip
                    label={getStatusLabel(status)}
                    size="small"
                    sx={{
                      height: 24,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      borderRadius: '6px',
                      ...(status === AppointmentStatus.APPROVED || status === AppointmentStatus.SCHEDULED ? {
                        bgcolor: 'rgba(34, 197, 94, 0.1)', color: '#16a34a'
                      } : status === AppointmentStatus.PENDING ? {
                        bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#d97706'
                      } : status === AppointmentStatus.CANCELLED || status === AppointmentStatus.REJECTED ? {
                        bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444'
                      } : {
                        bgcolor: 'rgba(148, 163, 184, 0.1)', color: '#64748b'
                      })
                    }}
                  />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* By Month */}
      <Paper sx={{
        p: 3,
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.05)'
      }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#1e293b' }}>
          Appointments by Month
        </Typography>
        <Grid container spacing={3}>
          {summaryData.byMonth.map((monthData: any) => {
            const isCurrentMonth = monthData.key === currentMonth;
            const statusCounts = Object.entries(monthData)
              .filter(([key]) => key !== 'key' && key !== 'monthLabel' && key !== 'total')
              .map(([status, count]) => ({ status, count: count as number }));

            return (
              <Grid item xs={12} sm={6} md={4} key={monthData.key}>
                <Card
                  elevation={0}
                  sx={{
                    height: '100%',
                    borderRadius: '20px',
                    border: isCurrentMonth ? '2px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(226, 232, 240, 0.8)',
                    bgcolor: isCurrentMonth ? 'rgba(59, 130, 246, 0.02)' : 'rgba(255, 255, 255, 0.6)',
                    transition: 'all 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 10px 20px rgba(0,0,0,0.05)',
                      bgcolor: 'rgba(255, 255, 255, 0.9)'
                    }
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                        {monthData.monthLabel}
                      </Typography>
                      {isCurrentMonth && (
                        <Chip
                          label="Current"
                          size="small"
                          sx={{
                            bgcolor: '#3b82f6',
                            color: 'white',
                            fontWeight: 700,
                            height: 24,
                            borderRadius: '6px'
                          }}
                        />
                      )}
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, mb: 2, color: '#1e293b' }}>
                      {monthData.total} <Typography component="span" variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>appointments</Typography>
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {statusCounts.map(({ status, count }) => (
                        <Chip
                          key={status}
                          label={`${getStatusLabel(status)}: ${count}`}
                          size="small"
                          variant="outlined"
                          sx={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            bgcolor: 'rgba(255, 255, 255, 0.5)',
                            ...(status === AppointmentStatus.APPROVED || status === AppointmentStatus.SCHEDULED ? {
                              color: '#16a34a', borderColor: 'rgba(22, 163, 74, 0.2)'
                            } : status === AppointmentStatus.PENDING ? {
                              color: '#d97706', borderColor: 'rgba(245, 158, 11, 0.2)'
                            } : status === AppointmentStatus.CANCELLED || status === AppointmentStatus.REJECTED ? {
                              color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)'
                            } : {
                              color: '#64748b'
                            })
                          }}
                        />
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Paper>
    </Box>
  );
}

