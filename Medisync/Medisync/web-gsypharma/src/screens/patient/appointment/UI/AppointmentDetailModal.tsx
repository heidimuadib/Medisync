import React from 'react';
import { Dialog, DialogContent, Box, Stack, Avatar, Typography, Button } from '@mui/material';
import { MapPin, Clock, Video, X, Calendar, Edit3, Trash2, FileText, QrCode } from 'lucide-react';
import { type Appointment, STATUS_CONFIG, formatAppointmentDate } from '../brain/appointment-core';
import { panelSx, subtle } from './panelStyles';

interface Props {
  appointment: Appointment | null;
  onClose: () => void;
  isDark: boolean;
  onReschedule?: (id: string) => void;
  onCancel?: (id: string) => void;
}

/**
 * Appointment detail dialog (spec §4.7): plain white, same fields and
 * actions, status as plain text, the real date formatted (not raw ISO).
 */
export const AppointmentDetailModal: React.FC<Props> = ({
  appointment, onClose, onReschedule, onCancel
}) => {
  const subtleFn = (o: number) => subtle(o);

  if (!appointment) return null;
  const sc = STATUS_CONFIG[appointment.status] || STATUS_CONFIG.PENDING;

  return (
    <Dialog
      open={Boolean(appointment)}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            ...panelSx,
            p: 0,
            overflow: 'hidden'
          }
        }
      }}>

      <Box sx={{ p: 3, pb: 3, bgcolor: '#ffffff', position: 'relative', borderBottom: `1px solid ${subtleFn(0.06)}` }}>
        <Box
          component="button"
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{ position: 'absolute', top: 12, right: 12, color: '#475569', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
        >
          <X size={20} />
        </Box>

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3, pr: 4 }}>
          <Stack direction="row" spacing={1} sx={{ color: 'text.secondary', alignItems: 'center' }}>
             <QrCode size={16} />
             <Typography variant="caption" sx={{ fontWeight: 700 }}>Reference: {appointment.id.substring(0, 8).toUpperCase()}</Typography>
          </Stack>
          <Typography variant="caption" sx={{ fontWeight: 700, color: sc.color }}>
            {sc.label}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <Avatar
            src={appointment.doctorAvatar}
            variant="rounded"
            sx={{ width: 84, height: 84, border: `2px solid #e2e8f0`, borderRadius: '6px' }}
          />
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>{appointment.doctorName}</Typography>
            <Typography variant="body1" sx={{ color: 'primary.main', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
               {appointment.specialization}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ p: 3, bgcolor: '#ffffff' }}>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, mb: 4 }}>
            <Box sx={{ p: 2.5, borderRadius: '6px', bgcolor: '#f8fafc', border: `1px solid ${subtleFn(0.06)}` }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>Scheduled date</Typography>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box sx={{ p: 1, borderRadius: '6px', bgcolor: '#eff6ff', color: 'primary.main' }}><Calendar size={20} /></Box>
                <Typography variant="body1" sx={{ fontWeight: 700 }}>{formatAppointmentDate(appointment.date)}</Typography>
              </Stack>
              {appointment.time && (
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mt: 1.5 }}>
                  <Box sx={{ p: 1, borderRadius: '6px', bgcolor: '#eff6ff', color: 'primary.main' }}><Clock size={20} /></Box>
                  <Typography variant="body1" sx={{ fontWeight: 700 }}>{appointment.time}</Typography>
                </Stack>
              )}
            </Box>
            <Box sx={{ p: 2.5, borderRadius: '6px', bgcolor: '#f8fafc', border: `1px solid ${subtleFn(0.06)}` }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>Consultation mode</Typography>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box sx={{ p: 1, borderRadius: '6px', bgcolor: '#eff6ff', color: 'primary.main' }}>
                  {appointment.type === 'VIRTUAL' ? <Video size={20} /> : <MapPin size={20} />}
                </Box>
                <Typography variant="body1" sx={{ fontWeight: 700 }}>{appointment.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}</Typography>
              </Stack>
            </Box>
          </Box>

          {/* Reason for visit */}
          <Box sx={{ p: 3, pt: 2.5, borderRadius: '6px', bgcolor: '#f8fafc', border: `1px solid #e2e8f0`, borderLeft: '4px solid #3b82f6', mb: 4 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>Reason for visit</Typography>
            <Typography variant="body1" sx={{ fontWeight: 400, lineHeight: 1.7, color: 'text.primary' }}>
               {appointment.reason || 'No reason provided for this appointment.'}
            </Typography>
          </Box>

          {/* Bottom Actions based on Status */}
          <Stack spacing={2}>
            {(appointment.status === 'PENDING' || appointment.status === 'APPROVED') && (
              <Stack direction="row" spacing={2}>
                <Button
                  fullWidth variant="outlined"
                  startIcon={<Edit3 size={18} />}
                  onClick={() => onReschedule?.(appointment.id)}
                  sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700, borderColor: subtleFn(0.1), textTransform: 'none' }}>
                  Manage schedule
                </Button>
                <Button
                  fullWidth variant="outlined" color="error"
                  startIcon={<Trash2 size={18} />}
                  onClick={() => onCancel?.(appointment.id)}
                  sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700, borderColor: 'error.main', opacity: 0.8, textTransform: 'none' }}>
                  Withdraw request
                </Button>
              </Stack>
            )}

            {appointment.status === 'COMPLETED' && (
              <Button
                fullWidth variant="outlined"
                startIcon={<FileText size={18} />}
                sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700, color: 'text.primary', borderColor: subtleFn(0.1), textTransform: 'none' }}>
                Access medical records
              </Button>
            )}
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
