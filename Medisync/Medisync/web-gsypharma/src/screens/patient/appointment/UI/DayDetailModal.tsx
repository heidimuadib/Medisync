import React from 'react';
import { Dialog, DialogTitle, Typography, DialogContent, Stack, Box, Avatar, Chip, Divider, DialogActions, Button } from '@mui/material';
import { Clock, MapPin, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { type Appointment, STATUS_CONFIG } from '../brain/appointment-core';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';

const getStatusIconHelper = (status: string) => {
  switch (status) {
    case 'PENDING': return <Clock size={14} />;
    case 'APPROVED':
    case 'COMPLETED': return <CheckCircle size={14} />;
    case 'CANCELLED': return <XCircle size={14} />;
    case 'NO_SHOW': return <AlertCircle size={14} />;
    default: return <Clock size={14} />;
  }
};

interface Props {
  selectedDayDetail: Appointment[] | null;
  onClose: () => void;
  isDark: boolean;
}

export const DayDetailModal: React.FC<Props> = ({ selectedDayDetail, onClose, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Dialog 
      open={Boolean(selectedDayDetail)} 
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          sx: { ...glassStyle, borderRadius: 5, backgroundImage: 'none' }
        }
      }}>
      <DialogTitle sx={{ fontWeight: 900, pb: 1 }}>Appointments for the Day</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {selectedDayDetail?.map((apt) => {
            const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
            return (
              <Box key={apt.id} sx={{ p: 2, borderRadius: 3, bgcolor: subtle(0.04), border: `1px solid ${subtle(0.08)}` }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1.5 }}>
                    <Avatar src={apt.doctorAvatar} sx={{ width: 40, height: 40, border: `1px solid ${sc.color}40` }}>
                      {apt.doctorName.replace('Dr. ', '').charAt(0)}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{apt.doctorName}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{apt.specialization}</Typography>
                    </Box>
                    <Chip 
                      size="small" 
                      icon={getStatusIconHelper(apt.status)}
                      label={sc.label} 
                      sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 800, fontSize: '0.65rem', height: 20 }} 
                    />
                  </Stack>
                  <Stack direction="row" spacing={3}>
                    <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700 }}>
                      <Clock size={12} /> {apt.time}
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700 }}>
                      <MapPin size={12} /> {apt.type}
                    </Typography>
                  </Stack>
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose} sx={{ fontWeight: 800 }}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};
