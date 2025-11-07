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
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { AppointmentStatus } from '../../../types/appointment.types';
import { format } from 'date-fns';

interface AllAppointmentsListProps {
  appointments: any[];
  loading?: boolean;
  onAppointmentClick?: (appointment: any) => void;
  onEditAppointment?: (appointment: any) => void;
  onCancelAppointment?: (appointment: any) => void;
  onApproveAppointment?: (appointment: any) => void;
}

export default function AllAppointmentsList({
  appointments,
  loading = false,
  onAppointmentClick,
  onEditAppointment,
  onCancelAppointment,
  onApproveAppointment,
}: AllAppointmentsListProps) {
  // Sort appointments by date (most recent first), then by priority
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      const dateA = new Date(a.appointmentDate || a.start_time || a.date);
      const dateB = new Date(b.appointmentDate || b.start_time || b.date);

      // Sort by date first (descending - most recent first)
      if (dateA.getTime() !== dateB.getTime()) {
        return dateB.getTime() - dateA.getTime();
      }

      // Then by queue number/priority
      if (a.queueNumber !== undefined && b.queueNumber !== undefined) {
        return a.queueNumber - b.queueNumber;
      }

      // Then by creation date
      const createdA = new Date(a.createdAt || a.created_at || 0);
      const createdB = new Date(b.createdAt || b.created_at || 0);
      return createdB.getTime() - createdA.getTime();
    });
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

  if (loading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading appointments...</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
          All Appointments
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Showing: <strong>{sortedAppointments.length}</strong> appointment{sortedAppointments.length !== 1 ? 's' : ''}
        </Typography>
      </Box>

      {/* Appointments List */}
      <Box sx={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {sortedAppointments.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No Appointments
            </Typography>
            <Typography variant="body2" color="text.secondary">
              No appointments found matching the current filters.
            </Typography>
          </Box>
        ) : (
          <List>
            {sortedAppointments.map((appointment, index) => {
              const doctorName = appointment.doctor
                ? `${appointment.doctor.firstName || appointment.doctor.first_name || ''} ${appointment.doctor.lastName || appointment.doctor.last_name || ''}`
                : appointment.doctor_name || 'Unknown Doctor';
              const patientName = appointment.patient
                ? `${appointment.patient.firstName || appointment.patient.first_name || ''} ${appointment.patient.lastName || appointment.patient.last_name || ''}`
                : appointment.patient_name || 'Unknown Patient';

              const queueNumber = appointment.queueNumber;
              const status = appointment.status || AppointmentStatus.SCHEDULED;
              const appointmentDate = appointment.appointmentDate || appointment.start_time || appointment.date;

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
                            <Typography variant="body2" component="span" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                              <strong>Date:</strong> {appointmentDate ? format(new Date(appointmentDate), 'MMMM d, yyyy') : 'N/A'}
                            </Typography>
                            {queueNumber !== undefined && (
                              <Typography variant="body2" component="span" color="primary" sx={{ display: 'block', mt: 0.5, fontWeight: 600 }}>
                                Priority #{queueNumber}
                              </Typography>
                            )}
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
        )}
      </Box>
    </Paper>
  );
}
