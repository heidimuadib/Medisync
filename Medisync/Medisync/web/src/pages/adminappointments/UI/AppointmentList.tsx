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
  isAdmin?: boolean;
}

export default function AppointmentList({
  appointments,
  selectedDate = new Date(),
  loading = false,
  onAppointmentClick,
  onEditAppointment,
  onCancelAppointment,
  onApproveAppointment,
  isAdmin = false,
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
    <Paper sx={{
      height: '600px',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      borderRadius: '24px',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      boxShadow: '0 20px 50px rgba(0,0,0,0.05)'
    }}>
      <Box sx={{
        p: 3,
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'linear-gradient(180deg, rgba(248,250,252,0.8) 0%, rgba(241,245,249,0.8) 100%)'
      }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
          Appointments for {format(selectedDate, 'MMMM d, yyyy')}
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
          {sortedAppointments.length} appointment{sortedAppointments.length !== 1 ? 's' : ''}
        </Typography>
      </Box>

      <Box sx={{
        flex: 1,
        overflow: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5
      }}>
        {sortedAppointments.map((appointment, index) => {
          const doctorName = appointment.doctor
            ? `${appointment.doctor.firstName || appointment.doctor.first_name || ''} ${appointment.doctor.lastName || appointment.doctor.last_name || ''}`
            : appointment.doctor_name || 'Unknown Doctor';
          const patientName = appointment.patient
            ? `${appointment.patient.firstName || appointment.patient.first_name || ''} ${appointment.patient.lastName || appointment.patient.last_name || ''}`
            : appointment.patient_name || 'Unknown Patient';

          const queueNumber = appointment.queueNumber;
          const status = appointment.status || AppointmentStatus.SCHEDULED;

          return (
            <Paper
              key={appointment.id}
              elevation={0}
              onClick={() => onAppointmentClick?.(appointment)}
              sx={{
                p: 2,
                borderRadius: '16px',
                border: '1px solid rgba(226, 232, 240, 0.8)',
                bgcolor: 'rgba(255, 255, 255, 0.6)',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 10px 20px rgba(0,0,0,0.05)',
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  borderColor: 'rgba(59, 130, 246, 0.3)'
                }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: 'transparent',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    width: 48,
                    height: 48,
                    fontSize: '1.1rem',
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                  }}
                >
                  {patientName.charAt(0).toUpperCase()}
                </Avatar>

                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                      {patientName}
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
                  </Box>

                  <Typography variant="body2" sx={{ color: '#64748b', mb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span style={{ fontWeight: 500 }}>Dr. {doctorName}</span>
                    {queueNumber !== undefined && (
                      <span style={{
                        background: 'rgba(59, 130, 246, 0.1)',
                        color: '#3b82f6',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        #{queueNumber}
                      </span>
                    )}
                  </Typography>

                  {appointment.reasonForVisit && (
                    <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 1, fontStyle: 'italic' }}>
                      "{appointment.reasonForVisit}"
                    </Typography>
                  )}
                </Box>
              </Box>

                {!isAdmin && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2, pt: 2, borderTop: '1px solid rgba(226, 232, 240, 0.6)' }}>
                    {status === AppointmentStatus.PENDING && onApproveAppointment && (
                      <Button
                        size="small"
                        startIcon={<CheckCircleIcon />}
                        onClick={(e) => {
                          e.stopPropagation();
                          onApproveAppointment(appointment);
                        }}
                        sx={{
                          color: '#16a34a',
                          borderColor: 'rgba(22, 163, 74, 0.2)',
                          '&:hover': { bgcolor: 'rgba(22, 163, 74, 0.05)', borderColor: '#16a34a' }
                        }}
                        variant="outlined"
                      >
                        Approve
                      </Button>
                    )}
                    {onEditAppointment && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditAppointment(appointment);
                        }}
                        sx={{ color: '#64748b', '&:hover': { color: '#3b82f6', bgcolor: 'rgba(59, 130, 246, 0.1)' } }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    )}
                    {onCancelAppointment && status !== AppointmentStatus.CANCELLED && status !== AppointmentStatus.COMPLETED && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCancelAppointment(appointment);
                        }}
                        sx={{ color: '#94a3b8', '&:hover': { color: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.1)' } }}
                      >
                        <CancelIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                )}
              </Paper>
          );
        })}
      </Box>
    </Paper>
  );
}

