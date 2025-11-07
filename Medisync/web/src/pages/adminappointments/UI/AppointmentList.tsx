import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Chip,
  Avatar,
  IconButton,
  Divider,
  CircularProgress,
  Button,
} from '@mui/material';
import {
  Edit as EditIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { AppointmentStatus } from '../../../types/appointment.types';
import { format } from 'date-fns';

interface AppointmentListProps {
  appointments: any[];
  selectedDate?: Date;
  loading?: boolean;
  onAppointmentClick?: (appointment: any) => void;
  onEditAppointment?: (appointment: any) => void;
  onCancelAppointment?: (appointment: any) => void;
  onApproveAppointment?: (appointment: any) => void;
}

export default function AppointmentList({
  appointments,
  selectedDate = new Date(),
  loading = false,
  onAppointmentClick,
  onEditAppointment,
  onCancelAppointment,
  onApproveAppointment,
}: AppointmentListProps) {
  // Filter appointments for selected date
  const filteredAppointments = useMemo(() => {
    if (!selectedDate) return appointments;

    const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
    return appointments.filter((appt) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return false;

      const dateStr = typeof apptDate === 'string' 
        ? apptDate.split('T')[0] 
        : format(new Date(apptDate), 'yyyy-MM-dd');
      
      return dateStr === selectedDateStr;
    });
  }, [appointments, selectedDate]);

  // Sort appointments by priority (queue number) or creation date
  // Since appointments are date-only, they're automatically prioritized by order of creation
  const sortedAppointments = useMemo(() => {
    return [...filteredAppointments].sort((a, b) => {
      // Sort by queue number if available (lower number = higher priority)
      if (a.queueNumber !== undefined && b.queueNumber !== undefined) {
        return a.queueNumber - b.queueNumber;
      }
      // Otherwise sort by creation date (earlier = higher priority)
      const dateA = new Date(a.createdAt || a.created_at || 0);
      const dateB = new Date(b.createdAt || b.created_at || 0);
      return dateA.getTime() - dateB.getTime();
    });
  }, [filteredAppointments]);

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
      case AppointmentStatus.COMPLETED:
        return 'Completed';
      case AppointmentStatus.CANCELLED:
        return 'Cancelled';
      case AppointmentStatus.IN_PROGRESS:
        return 'In Progress';
      case AppointmentStatus.PENDING:
        return 'Pending';
      case AppointmentStatus.REJECTED:
        return 'Rejected';
      default:
        return status;
    }
  };

  const formatTime = (time: string) => {
    if (!time) return 'N/A';
    // Handle both "HH:mm" and "HH:mm:ss" formats
    const parts = time.split(':');
    if (parts.length >= 2) {
      const hours = parseInt(parts[0], 10);
      const minutes = parts[1];
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${minutes} ${ampm}`;
    }
    return time;
  };

  if (loading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading appointments...</Typography>
      </Paper>
    );
  }

  if (sortedAppointments.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', height: '100%' }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No Appointments
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {selectedDate
            ? `No appointments scheduled for ${format(selectedDate, 'MMMM d, yyyy')}`
            : 'Select a date to view appointments'}
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ height: '600px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Appointments for {format(selectedDate, 'MMMM d, yyyy')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {sortedAppointments.length} appointment{sortedAppointments.length !== 1 ? 's' : ''}
        </Typography>
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto' }}>
        <List>
          {sortedAppointments.map((appointment, index) => {
            const doctorName = appointment.doctor
              ? `${appointment.doctor.firstName || appointment.doctor.first_name || ''} ${appointment.doctor.lastName || appointment.doctor.last_name || ''}`
              : appointment.doctor_name || 'Unknown Doctor';
            const patientName = appointment.patient
              ? `${appointment.patient.firstName || appointment.patient.first_name || ''} ${appointment.patient.lastName || appointment.patient.last_name || ''}`
              : appointment.patient_name || 'Unknown Patient';

            // Date-only appointments - show queue number/priority instead of time
            const queueNumber = appointment.queueNumber;
            const status = appointment.status || AppointmentStatus.SCHEDULED;

            return (
              <React.Fragment key={appointment.id}>
                <ListItem
                  disablePadding
                  secondaryAction={
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      {status === AppointmentStatus.PENDING && onApproveAppointment && (
                        <IconButton
                          size="small"
                          color="success"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApproveAppointment(appointment);
                          }}
                        >
                          <CheckCircleIcon fontSize="small" />
                        </IconButton>
                      )}
                      {onEditAppointment && (
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditAppointment(appointment);
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      )}
                      {onCancelAppointment && status !== AppointmentStatus.CANCELLED && status !== AppointmentStatus.COMPLETED && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCancelAppointment(appointment);
                          }}
                        >
                          <CancelIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  }
                >
                  <ListItemButton onClick={() => onAppointmentClick?.(appointment)}>
                    <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                      {patientName.charAt(0).toUpperCase()}
                    </Avatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
                            {patientName}
                          </Typography>
                          <Chip
                            label={getStatusLabel(status)}
                            color={getStatusColor(status) as any}
                            size="small"
                          />
                        </Box>
                      }
                      primaryTypographyProps={{ component: 'div' }}
                      secondary={
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                            {queueNumber !== undefined && (
                              <Typography variant="body2" component="span" color="primary" sx={{ fontWeight: 600 }}>
                                Priority #{queueNumber}
                              </Typography>
                            )}
                            {!queueNumber && (
                              <Typography variant="body2" component="span" color="text.secondary">
                                Date-only appointment
                              </Typography>
                            )}
                          </Box>
                          <Typography variant="body2" component="span" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            Dr. {doctorName}
                          </Typography>
                          {appointment.reasonForVisit && (
                            <Typography variant="caption" component="span" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                              {appointment.reasonForVisit}
                            </Typography>
                          )}
                        </Box>
                      }
                      secondaryTypographyProps={{ component: 'div' }}
                    />
                  </ListItemButton>
                </ListItem>
                {index < sortedAppointments.length - 1 && <Divider />}
              </React.Fragment>
            );
          })}
        </List>
      </Box>
    </Paper>
  );
}

