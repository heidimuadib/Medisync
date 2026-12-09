import React from 'react';
import {
  Dialog, DialogContent, Box, Typography, Avatar,
  Stack, Button, IconButton
} from '@mui/material';
import { X, Calendar, Stethoscope, Mail, Phone, FileText, CheckCircle, XCircle } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

/**
 * Appointment detail modal — a plain white dialog (spec §4.17). Same
 * fields, same Approve / Decline actions. No colour top bar, no purple
 * icon, no status tint.
 */

interface Props {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  onUpdateStatus: (id: string, status: string) => void;
  isActioning: boolean;
}

export const StaffAppointmentDetailModal: React.FC<Props> = ({
  open, onClose, appointment, onUpdateStatus, isActioning
}) => {
  if (!appointment) return null;

  const sc = STATUS_CONFIG[appointment.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
  const isPending = appointment.status?.toUpperCase() === 'PENDING';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '6px',
            background: '#ffffff',
            backgroundImage: 'none',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
            overflow: 'hidden'
          }
        }
      }}
    >
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          Appointment Details
        </Typography>
        <IconButton onClick={onClose} size="small" aria-label="Close" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4 }}>
        <Stack spacing={4}>
          {/* Patient Profile */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Avatar sx={{
              width: 70, height: 70,
              bgcolor: '#3b82f6', color: '#fff',
              fontWeight: 800, fontSize: '1.2rem',
            }}>
              {appointment.patient_first_name[0]}{appointment.patient_last_name[0]}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
                {appointment.patient_first_name} {appointment.patient_last_name}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                {sc.label}
              </Typography>
            </Box>
          </Box>

          {/* Core Info Grid */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
            <Box sx={{ flex: 1 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Date &amp; time</Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Calendar size={18} color="#475569" />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {new Date(appointment.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Clinician</Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Stethoscope size={18} color="#3b82f6" />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Dr. {appointment.doctor_first_name} {appointment.doctor_last_name}</Typography>
                  </Stack>
                </Box>
              </Stack>
            </Box>

            <Box sx={{ flex: 1 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Contact info</Typography>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Phone size={14} color="#64748b" />
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>{appointment.patient_phone || 'N/A'}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Mail size={14} color="#64748b" />
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>{appointment.patient_email || appointment.patient_email_direct || 'N/A'}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Stack>

          {/* Clinical Reason */}
          <Box sx={{ p: 3, borderRadius: '6px', bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1.5 }}>Reason for visit</Typography>
            <Stack direction="row" spacing={2}>
              <FileText size={20} color="#475569" />
              <Typography variant="body2" sx={{ lineHeight: 1.6, fontWeight: 500 }}>
                {appointment.reason_for_visit}
              </Typography>
            </Stack>
          </Box>

          {/* Actions */}
          {isPending && (
            <Stack direction="row" spacing={2} sx={{ pt: 2 }}>
              <Button
                fullWidth variant="contained" size="large"
                onClick={() => onUpdateStatus(appointment.id, 'APPROVED')}
                disabled={isActioning}
                startIcon={<CheckCircle size={20} />}
                sx={{ bgcolor: '#3b82f6', fontWeight: 800, borderRadius: '6px', py: 1.5, '&:hover': { bgcolor: '#2563eb' } }}
              >
                {isActioning ? 'Approving...' : 'Approve Appointment'}
              </Button>
              <Button
                fullWidth variant="outlined" size="large"
                onClick={() => onUpdateStatus(appointment.id, 'CANCELLED')}
                disabled={isActioning}
                startIcon={<XCircle size={20} />}
                sx={{ borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444', fontWeight: 800, borderRadius: '6px', py: 1.5, '&:hover': { bgcolor: 'rgba(239,68,68,0.05)', borderColor: '#ef4444' } }}
              >
                Decline
              </Button>
            </Stack>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
