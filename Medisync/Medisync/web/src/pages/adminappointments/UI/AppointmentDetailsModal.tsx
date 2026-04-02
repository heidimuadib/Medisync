import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider,
  Grid,
  TextField,
  IconButton,
} from '@mui/material';
import {
  Close as CloseIcon,
  Edit as EditIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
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
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Appointment Details</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent>
        {error && (
          <Box sx={{ mb: 2, p: 1, bgcolor: 'error.light', color: 'error.contrastText', borderRadius: 1 }}>
            {error}
          </Box>
        )}

        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">{patientName}</Typography>
              <Chip label={getStatusLabel(status)} color={getStatusColor(status) as any} />
            </Box>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Patient
            </Typography>
            <Typography variant="body1">{patientName}</Typography>
            {appointment.patient?.email && (
              <Typography variant="body2" color="text.secondary">
                {appointment.patient.email}
              </Typography>
            )}
            {appointment.patient?.phoneNumber && (
              <Typography variant="body2" color="text.secondary">
                {appointment.patient.phoneNumber}
              </Typography>
            )}
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Doctor
            </Typography>
            <Typography variant="body1">Dr. {doctorName}</Typography>
            {appointment.doctor?.specialization && (
              <Typography variant="body2" color="text.secondary">
                {appointment.doctor.specialization}
              </Typography>
            )}
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Date
            </Typography>
            <Typography variant="body1">
              {appointmentDate ? format(new Date(appointmentDate), 'MMMM d, yyyy') : 'N/A'}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Priority
            </Typography>
            <Typography variant="body1">
              {queueNumber !== undefined ? `Queue #${queueNumber}` : 'Date-only appointment (automatic priority)'}
            </Typography>
          </Grid>

          {appointment.reasonForVisit && (
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">
                Reason for Visit
              </Typography>
              <Typography variant="body1">{appointment.reasonForVisit}</Typography>
            </Grid>
          )}

          {appointment.notes && (
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">
                Notes
              </Typography>
              <Typography variant="body1">{appointment.notes}</Typography>
            </Grid>
          )}

          {appointment.queueNumber && (
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Queue Number
              </Typography>
              <Typography variant="body1">{appointment.queueNumber}</Typography>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        {!isAdmin && status === AppointmentStatus.PENDING && (
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircleIcon />}
            onClick={handleApprove}
            disabled={loading}
          >
            Approve
          </Button>
        )}
        {!isAdmin && status !== AppointmentStatus.CANCELLED && status !== AppointmentStatus.COMPLETED && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<CancelIcon />}
            onClick={handleCancel}
            disabled={loading}
          >
            Cancel Appointment
          </Button>
        )}
        <Button onClick={onClose} disabled={loading}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

