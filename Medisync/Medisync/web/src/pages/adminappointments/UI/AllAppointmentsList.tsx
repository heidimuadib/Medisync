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

    <Paper sx={{
      p: 0,
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      borderRadius: '24px',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
      overflow: 'hidden'
    }}>
      <Box sx={{
        p: 3,
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'linear-gradient(180deg, rgba(248,250,252,0.8) 0%, rgba(241,245,249,0.8) 100%)'
      }}>
        <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 700, color: '#1e293b' }}>
          All Appointments
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          Showing: <strong>{sortedAppointments.length}</strong> appointment{sortedAppointments.length !== 1 ? 's' : ''}
        </Typography>
      </Box>

      {/* Appointments List */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        minHeight: 0,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        p: 3
      }}>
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
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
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
                <Paper
                  key={appointment.id}
                  elevation={0}
                  onClick={() => onAppointmentClick?.(appointment)}
                  sx={{
                    p: 2.5,
                    borderRadius: '20px',
                    border: '1px solid rgba(226, 232, 240, 0.8)',
                    bgcolor: 'rgba(255, 255, 255, 0.6)',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 12px 24px rgba(0,0,0,0.06)',
                      bgcolor: 'rgba(255, 255, 255, 0.95)',
                      borderColor: 'rgba(59, 130, 246, 0.3)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2.5 }}>
                    <Avatar
                      sx={{
                        bgcolor: 'transparent',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        width: 56,
                        height: 56,
                        fontSize: '1.25rem',
                        fontWeight: 700,
                        boxShadow: '0 8px 16px rgba(59, 130, 246, 0.25)'
                      }}
                    >
                      {patientName.charAt(0).toUpperCase()}
                    </Avatar>

                    <Box sx={{ flex: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', lineHeight: 1.2, mb: 0.5 }}>
                            {patientName}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: 1 }}>
                            <span style={{ fontWeight: 500 }}>Dr. {doctorName}</span>
                          </Typography>
                        </Box>
                        <Chip
                          label={getStatusLabel(status)}
                          size="small"
                          sx={{
                            height: 28,
                            px: 1,
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '8px',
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

                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(241, 245, 249, 0.6)', px: 1.5, py: 0.5, borderRadius: '8px' }}>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            DATE
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155' }}>
                            {appointmentDate ? format(new Date(appointmentDate), 'MMM d, yyyy') : 'N/A'}
                          </Typography>
                        </Box>

                        {queueNumber !== undefined && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(59, 130, 246, 0.08)', px: 1.5, py: 0.5, borderRadius: '8px' }}>
                            <Typography variant="caption" sx={{ fontWeight: 600, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              PRIORITY
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#2563eb' }}>
                              #{queueNumber}
                            </Typography>
                          </Box>
                        )}
                      </Box>

                      {appointment.reasonForVisit && (
                        <Typography variant="body2" sx={{ color: '#64748b', mt: 2, fontStyle: 'italic', bgcolor: 'rgba(248, 250, 252, 0.8)', p: 1.5, borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.6)' }}>
                          "{appointment.reasonForVisit}"
                        </Typography>
                      )}

                      {status === AppointmentStatus.PENDING && onApproveAppointment && (
                        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                          <Button
                            size="small"
                            startIcon={<CheckCircleIcon />}
                            onClick={(e) => {
                              e.stopPropagation();
                              onApproveAppointment(appointment);
                            }}
                            variant="contained"
                            sx={{
                              bgcolor: '#16a34a',
                              boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)',
                              borderRadius: '10px',
                              textTransform: 'none',
                              fontWeight: 600,
                              '&:hover': { bgcolor: '#15803d' }
                            }}
                          >
                            Approve Appointment
                          </Button>
                        </Box>
                      )}
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </Box>
    </Paper>
  );
}
