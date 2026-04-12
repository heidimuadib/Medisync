import React from 'react';
import { Dialog, DialogContent, Box, Stack, Avatar, Typography, Button, Divider, Fade, Chip, IconButton } from '@mui/material';
import { MapPin, Clock, Video, X, Calendar, Edit3, Trash2, ArrowRight, Stethoscope, Activity, FileText, QrCode } from 'lucide-react';
import { type Appointment, STATUS_CONFIG } from '../brain/appointment-core';
import { getGlassStyle, getSubtle, getStatusIcon } from './glassStyles.tsx';

interface Props {
  appointment: Appointment | null;
  onClose: () => void;
  isDark: boolean;
  onReschedule?: (id: string) => void;
  onCancel?: (id: string) => void;
}

export const AppointmentDetailModal: React.FC<Props> = ({ 
  appointment, onClose, isDark, onReschedule, onCancel 
}) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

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
            ...glassStyle, 
            borderRadius: 6, 
            backgroundImage: 'none',
            p: 0,
            overflow: 'hidden'
          }
        }
      }}>
      
      {/* Clinical Header Profile Area */}
      <Box sx={{ p: 4, pb: 4, bgcolor: subtle(0.02), position: 'relative', borderBottom: `1px solid ${subtle(0.06)}` }}>
        <IconButton 
          onClick={onClose}
          sx={{ position: 'absolute', top: 12, right: 12, color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Stack direction="row" spacing={1} sx={{ color: 'text.secondary', alignItems: 'center' }}>
             <QrCode size={16} />
             <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1.5 }}>ENCOUNTER REF: {appointment.id.substring(0,8).toUpperCase()}</Typography>
          </Stack>
          <Chip 
            icon={getStatusIcon(appointment.status)} 
            label={sc.label} 
            sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 900, px: 2, borderRadius: 1.5, height: 26, fontSize: '0.7rem' }} 
          />
        </Stack>

        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <Avatar 
            src={appointment.doctorAvatar} 
            variant="rounded"
            sx={{ width: 84, height: 84, border: `2px solid ${sc.color}40`, boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: 4 }} 
          />
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.5, color: 'text.primary' }}>{appointment.doctorName}</Typography>
            <Typography variant="body1" sx={{ color: 'primary.main', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
               <Stethoscope size={18} /> {appointment.specialization}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        {/* Clinical Dossier View */}
        <Box sx={{ p: 4, bgcolor: isDark ? '#000000' : '#ffffff' }}>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, mb: 4 }}>
            <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.06)}`, boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, mb: 1, display: 'block' }}>SCHEDULED DATE</Typography>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: subtle(0.04), color: 'primary.main' }}><Calendar size={20} /></Box>
                <Typography variant="body1" sx={{ fontWeight: 800 }}>{appointment.date}</Typography>
              </Stack>
            </Box>
            <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.06)}`, boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, mb: 1, display: 'block' }}>CONSULTATION MODE</Typography>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box sx={{ p: 1, borderRadius: 2, bgcolor: subtle(0.04), color: appointment.type === 'VIRTUAL' ? '#8b5cf6' : '#3b82f6' }}>
                  {appointment.type === 'VIRTUAL' ? <Video size={20} /> : <MapPin size={20} />}
                </Box>
                <Typography variant="body1" sx={{ fontWeight: 800 }}>{appointment.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}</Typography>
              </Stack>
            </Box>
          </Box>

          {/* Chief Complaint */}
          <Box sx={{ p: 3, pt: 2.5, borderRadius: 4, bgcolor: isDark ? 'rgba(59,130,246,0.05)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(59,130,246,0.1)' : '#e2e8f0'}`, borderLeft: '4px solid #3b82f6', mb: 5 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: 'center', color: 'primary.main' }}>
               <Activity size={18} />
               <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: 1.5 }}>CHIEF COMPLAINT</Typography>
            </Stack>
            <Typography variant="body1" sx={{ fontWeight: 500, lineHeight: 1.7, color: 'text.primary' }}>
               {appointment.reason || 'No clinical notes or chief complaint provided prior to encounter.'}
            </Typography>
          </Box>

          {/* Bottom Actions based on Status */}
          <Stack spacing={2}>
            {appointment.status === 'PENDING' && (
              <Stack direction="row" spacing={2}>
                <Button 
                  fullWidth variant="outlined" 
                  startIcon={<Edit3 size={18} />}
                  onClick={() => onReschedule?.(appointment.id)}
                  sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: subtle(0.1) }}>
                  Manage Schedule
                </Button>
                <Button 
                  fullWidth variant="outlined" color="error"
                  startIcon={<Trash2 size={18} />}
                  onClick={() => onCancel?.(appointment.id)}
                  sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: 'error.main', opacity: 0.8 }}>
                  Withdraw Request
                </Button>
              </Stack>
            )}

            {appointment.status === 'APPROVED' && (
              <Stack spacing={2}>
                <Stack direction="row" spacing={2}>
                  <Button 
                    fullWidth variant="outlined" 
                    startIcon={<Edit3 size={18} />}
                    onClick={() => onReschedule?.(appointment.id)}
                    sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: subtle(0.1) }}>
                    Manage Schedule
                  </Button>
                  <Button 
                    fullWidth variant="outlined" color="error"
                    startIcon={<Trash2 size={18} />}
                    onClick={() => onCancel?.(appointment.id)}
                    sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: 'error.main', opacity: 0.8 }}>
                    Withdraw Request
                  </Button>
                </Stack>
              </Stack>
            )}

            {appointment.status === 'COMPLETED' && (
              <Button 
                fullWidth variant="outlined" 
                startIcon={<FileText size={18} />}
                sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, color: 'text.primary', borderColor: subtle(0.1) }}>
                Access Medical Records
              </Button>
            )}
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
