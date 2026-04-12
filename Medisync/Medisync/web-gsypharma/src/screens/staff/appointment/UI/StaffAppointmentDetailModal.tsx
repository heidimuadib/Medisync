import React from 'react';
import { 
  Dialog, DialogContent, Box, Typography, Avatar, Grid, 
  Chip, Divider, Stack, Button, IconButton, alpha, useTheme
} from '@mui/material';
import { X, Calendar, Clock, Stethoscope, Mail, Phone, MapPin, FileText, CheckCircle, XCircle } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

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
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subtle = (o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`;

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
            borderRadius: 6,
            background: isDark ? '#0f172a' : '#fff',
            backgroundImage: 'none',
            border: `1px solid ${subtle(0.1)}`,
            boxShadow: '0 24px 70px rgba(0,0,0,0.5)',
            overflow: 'hidden'
          }
        }
      }}
    >
      <Box sx={{ height: 6, bgcolor: sc.color }} />
      
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${subtle(0.05)}` }}>
        <Typography variant="h6" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif' }}>
          Appointment Details
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4 }}>
        <Stack spacing={4}>
          {/* Patient Profile */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Avatar sx={{ 
              width: 70, height: 70, 
              bgcolor: alpha(sc.color, 0.1), color: sc.color,
              fontWeight: 900, fontSize: '1.2rem',
              border: `1.5px solid ${alpha(sc.color, 0.2)}`
            }}>
              {appointment.patient_first_name[0]}{appointment.patient_last_name[0]}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 0.5 }}>
                {appointment.patient_first_name} {appointment.patient_last_name}
              </Typography>
              <Chip 
                label={sc.label} 
                size="small"
                sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 900, fontSize: '0.65rem', letterSpacing: 1 }}
              />
            </Box>
          </Box>

          {/* Core Info Grid */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
            <Box sx={{ flex: 1 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1 }}>DATE & TIME</Typography>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Calendar size={18} color="#8b5cf6" />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {new Date(appointment.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1 }}>CLINICIAN</Typography>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Stethoscope size={18} color="#3b82f6" />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Dr. {appointment.doctor_first_name} {appointment.doctor_last_name}</Typography>
                  </Stack>
                </Box>
              </Stack>
            </Box>

            <Box sx={{ flex: 1 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1 }}>CONTACT INFO</Typography>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Phone size={14} color="#64748b" />
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>{appointment.patient_phone || 'N/A'}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Mail size={14} color="#64748b" />
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>{appointment.patient_email || appointment.patient_email_direct || 'N/A'}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Stack>

          {/* Clinical Reason */}
          <Box sx={{ p: 3, borderRadius: 4, bgcolor: subtle(0.03), border: `1px solid ${subtle(0.05)}` }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1.5 }}>REASON FOR VISIT</Typography>
            <Stack direction="row" spacing={2}>
              <FileText size={20} color={sc.color} />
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
                sx={{ bgcolor: '#10b981', fontWeight: 900, borderRadius: 3, py: 1.5, '&:hover': { bgcolor: '#059669' } }}
              >
                {isActioning ? 'Approving...' : 'Approve Appointment'}
              </Button>
              <Button
                fullWidth variant="outlined" size="large"
                onClick={() => onUpdateStatus(appointment.id, 'CANCELLED')}
                disabled={isActioning}
                startIcon={<XCircle size={20} />}
                sx={{ borderColor: alpha('#ef4444', 0.3), color: '#ef4444', fontWeight: 900, borderRadius: 3, py: 1.5, '&:hover': { bgcolor: alpha('#ef4444', 0.05), borderColor: '#ef4444' } }}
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
