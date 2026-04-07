import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  Button,
  Typography,
  Box,
  Chip,
  Grid,
  IconButton,
  Avatar,
  Paper,
} from '@mui/material';
import {
  Close as CloseIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
  Person as PersonIcon,
  MedicalServices as DoctorIcon,
  EventNote as EventIcon,
  Assignment as ReasonIcon,
} from '@mui/icons-material';
import { AppointmentStatus } from '../../../types/appointment.types';
import { format } from 'date-fns';
import { appointmentService } from '../../../services/appointment.service';

interface AppointmentDetailsModalProps {
  open: boolean;
  appointment: any | null;
  onClose: () => void;
  onUpdate?: () => void;
  isAdmin?: boolean;
}

export default function AppointmentDetailsModal({
  open,
  appointment,
  onClose,
  onUpdate,
  isAdmin = false,
}: AppointmentDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!appointment) return null;

  const doctorName = appointment.doctor
    ? `${appointment.doctor.firstName || appointment.doctor.first_name || ''} ${appointment.doctor.lastName || appointment.doctor.last_name || ''}`
    : appointment.doctor_name || 'Unknown Doctor';
  const patientName = appointment.patient
    ? `${appointment.patient.firstName || appointment.patient.first_name || ''} ${appointment.patient.lastName || appointment.patient.last_name || ''}`
    : appointment.patient_name || 'Unknown Patient';

  const status = appointment.status || AppointmentStatus.SCHEDULED;
  const appointmentDate = appointment.appointmentDate || appointment.start_time || appointment.date;
  const queueNumber = appointment.queueNumber;

  const getStatusConfig = (status: AppointmentStatus | string) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
      case AppointmentStatus.APPROVED:
        return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', label: 'Approved' };
      case AppointmentStatus.COMPLETED:
        return { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)', label: 'Completed' };
      case AppointmentStatus.CANCELLED:
        return { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', label: 'Cancelled' };
      case AppointmentStatus.IN_PROGRESS:
        return { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', label: 'In Progress' };
      case AppointmentStatus.PENDING:
        return { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', label: 'Pending' };
      case AppointmentStatus.REJECTED:
        return { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', label: 'Rejected' };
      default:
        return { color: '#64748b', bg: 'rgba(100, 116, 139, 0.1)', label: status };
    }
  };

  const statusConfig = getStatusConfig(status);

  const handleApprove = async () => {
    if (!appointment.id) return;
    setLoading(true);
    setError(null);

    try {
      await appointmentService.approveAppointment(appointment.id);
      onUpdate?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to approve appointment');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!appointment.id) return;
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await appointmentService.cancelStaffAppointment(appointment.id);
      onUpdate?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to cancel appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.6)'
        }
      }}
    >
      <Box sx={{ 
        px: 4, 
        py: 3, 
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'linear-gradient(135deg, rgba(248,250,252,0.9) 0%, rgba(241,245,249,0.9) 100%)',
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar 
            sx={{ 
              bgcolor: 'rgba(37, 99, 235, 0.1)', 
              color: '#2563eb', 
              fontWeight: 800,
              width: 52,
              height: 52,
              border: '2px solid rgba(37, 99, 235, 0.2)'
            }}
          >
            {patientName.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {patientName}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
              Appointment Record
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Chip 
            label={statusConfig.label} 
            sx={{ 
              fontWeight: 800, 
              color: statusConfig.color, 
              bgcolor: statusConfig.bg,
              borderRadius: '10px',
              px: 1,
              height: 32,
              border: `1px solid ${statusConfig.color}40`,
              boxShadow: `0 2px 8px ${statusConfig.color}20`,
              textTransform: 'uppercase',
              fontSize: '0.75rem'
            }} 
          />
          <IconButton 
            onClick={onClose} 
            sx={{ 
              bgcolor: 'rgba(15, 23, 42, 0.04)', 
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.08)' } 
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      <DialogContent sx={{ p: 4, bgcolor: '#f8fafc' }}>
        {error && (
          <Box sx={{ mb: 3, p: 2, bgcolor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '12px', fontWeight: 500 }}>
            {error}
          </Box>
        )}

        <Grid container spacing={3}>
          {/* Patient Details */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid #e2e8f0', bgcolor: 'white', height: '100%', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '10px', bgcolor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex' }}>
                  <PersonIcon />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.1rem' }}>
                  Patient Information
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Full Name</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#334155' }}>{patientName}</Typography>
                </Box>
                {appointment.patient?.email && (
                  <Box>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: '#475569' }}>{appointment.patient.email}</Typography>
                  </Box>
                )}
                {appointment.patient?.phoneNumber && (
                  <Box>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phone</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: '#475569' }}>{appointment.patient.phoneNumber}</Typography>
                  </Box>
                )}
              </Box>
            </Paper>
          </Grid>

          {/* Doctor Details */}
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid #e2e8f0', bgcolor: 'white', height: '100%', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '10px', bgcolor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex' }}>
                  <DoctorIcon />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.1rem' }}>
                  Doctor Details
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Physician</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#334155' }}>Dr. {doctorName}</Typography>
                </Box>
                {appointment.doctor?.specialization && (
                  <Box>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department / Specialization</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: '#475569' }}>{appointment.doctor.specialization}</Typography>
                  </Box>
                )}
              </Box>
            </Paper>
          </Grid>

          {/* Appointment Schedule */}
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid #e2e8f0', bgcolor: 'white', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '10px', bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', display: 'flex' }}>
                  <EventIcon />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.1rem' }}>
                  Schedule & Priority
                </Typography>
              </Box>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scheduled Date</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a', mt: 0.5 }}>
                      {appointmentDate ? format(new Date(appointmentDate), 'EEEE, MMMM d, yyyy') : 'N/A'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                    <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Priority Status</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#0f172a', mt: 0.5 }}>
                      {queueNumber !== undefined ? `Queue Ticket #${queueNumber}` : 'Date-only (Auto Priority)'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Reason & Notes */}
          {(appointment.reasonForVisit || appointment.notes) && (
            <Grid item xs={12}>
              <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid #e2e8f0', bgcolor: 'white', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <Box sx={{ p: 1, borderRadius: '10px', bgcolor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', display: 'flex' }}>
                    <ReasonIcon />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.1rem' }}>
                    Clinical Notes
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {appointment.reasonForVisit && (
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Reason for Visit</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500, color: '#334155', mt: 0.5, p: 2, bgcolor: '#f1f5f9', borderRadius: '8px', borderLeft: '4px solid #8b5cf6' }}>
                        {appointment.reasonForVisit}
                      </Typography>
                    </Box>
                  )}

                  {appointment.notes && (
                    <Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Additional Notes</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 400, color: '#475569', mt: 0.5, p: 2, bgcolor: '#f8fafc', borderRadius: '8px' }}>
                        {appointment.notes}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Paper>
            </Grid>
          )}
        </Grid>
      </DialogContent>

      <Box sx={{ 
        p: 3, 
        borderTop: '1px solid rgba(226, 232, 240, 0.8)',
        bgcolor: 'white',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 2
      }}>
        <Button 
          onClick={onClose} 
          disabled={loading}
          sx={{ 
            borderRadius: '12px', 
            textTransform: 'none', 
            fontWeight: 700,
            color: '#64748b',
            px: 3,
            '&:hover': { bgcolor: '#f1f5f9' }
          }}
        >
          Close
        </Button>
        
        {!isAdmin && status !== AppointmentStatus.CANCELLED && status !== AppointmentStatus.COMPLETED && (
          <Button
            variant="outlined"
            startIcon={<CancelIcon />}
            onClick={handleCancel}
            disabled={loading}
            sx={{ 
              borderRadius: '12px', 
              textTransform: 'none', 
              fontWeight: 700,
              color: '#ef4444',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              px: 3,
              '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.05)', borderColor: '#ef4444' }
            }}
          >
            Cancel Appointment
          </Button>
        )}

        {!isAdmin && status === AppointmentStatus.PENDING && (
          <Button
            variant="contained"
            startIcon={<CheckCircleIcon />}
            onClick={handleApprove}
            disabled={loading}
            sx={{ 
              borderRadius: '12px', 
              textTransform: 'none', 
              fontWeight: 700,
              px: 3,
              bgcolor: '#10b981',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)',
              '&:hover': { bgcolor: '#059669', boxShadow: '0 6px 16px rgba(16, 185, 129, 0.3)' }
            }}
          >
            Approve Request
          </Button>
        )}
      </Box>
    </Dialog>
  );
}
