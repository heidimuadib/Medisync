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
    const byMonth: { [key: string]: { monthLabel: string; total: number; [status: string]: any } } = {};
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Overall Statistics */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Overall Summary
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  Total Appointments
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 600 }}>
                  {summaryData.total}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          {Object.entries(summaryData.byStatus).map(([status, count]) => (
            <Grid item xs={12} sm={6} md={3} key={status}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {getStatusLabel(status)}
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 600 }}>
                    {count}
                  </Typography>
                  <Chip
                    label={getStatusLabel(status)}
                    color={getStatusColor(status) as any}
                    size="small"
                    sx={{ mt: 1 }}
                  />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* By Month */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Appointments by Month
        </Typography>
        <Grid container spacing={2}>
          {summaryData.byMonth.map((monthData: any) => {
            const isCurrentMonth = monthData.key === currentMonth;
            const statusCounts = Object.entries(monthData)
              .filter(([key]) => key !== 'key' && key !== 'monthLabel' && key !== 'total')
              .map(([status, count]) => ({ status, count: count as number }));

            return (
              <Grid item xs={12} sm={6} md={4} key={monthData.key}>
                <Card
                  sx={{
                    border: isCurrentMonth ? '2px solid' : '1px solid',
                    borderColor: isCurrentMonth ? 'primary.main' : 'divider',
                    bgcolor: isCurrentMonth ? 'primary.light' : 'background.paper',
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {monthData.monthLabel}
                      </Typography>
                      {isCurrentMonth && (
                        <Chip label="Current" size="small" color="primary" />
                      )}
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                      {monthData.total} appointment{monthData.total !== 1 ? 's' : ''}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                      {statusCounts.map(({ status, count }) => (
                        <Chip
                          key={status}
                          label={`${getStatusLabel(status)}: ${count}`}
                          color={getStatusColor(status) as any}
                          size="small"
                          variant="outlined"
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

