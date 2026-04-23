import React from 'react';
import { 
  Dialog, DialogContent, Box, Typography, Avatar, Grid, 
  IconButton, alpha, useTheme, Stack 
} from '@mui/material';
import { X, ArrowRight, Calendar } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { MONTH_NAMES } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

interface Props {
  open: boolean;
  onClose: () => void;
  appointments: Appointment[];
  day: number | null;
  month: number;
  year: number;
  onSelectAppointment: (apt: Appointment) => void;
}

export const StaffAppointmentMultiModal: React.FC<Props> = ({
  open, onClose, appointments, day, month, year, onSelectAppointment
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subtle = (o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`;

  if (!day) return null;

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
            maxHeight: '80vh'
          }
        }
      }}
    >
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${subtle(0.05)}` }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Calendar size={20} color="#3b82f6" />
          <Typography variant="h6" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif' }}>
            {MONTH_NAMES[month]} {day}, {year}
          </Typography>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 3 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, mb: 2, display: 'block', letterSpacing: 1 }}>
          SELECT A PATIENT ({appointments.length})
        </Typography>
        
        <Stack spacing={2}>
          {appointments.map((apt) => {
            const sc = STATUS_CONFIG[apt.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
            return (
              <Box 
                key={apt.id}
                onClick={() => {
                  onSelectAppointment(apt);
                  onClose();
                }}
                sx={{ 
                  p: 2, borderRadius: 4, bgcolor: subtle(0.03), 
                  border: `1px solid ${subtle(0.05)}`, cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: alpha(sc.color, 0.05), transform: 'translateX(6px)', borderColor: sc.color } 
                }}
              >
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar sx={{ 
                    width: 48, height: 48, 
                    bgcolor: alpha(sc.color, 0.1), color: sc.color, 
                    fontWeight: 900, fontSize: '1rem',
                    border: `1px solid ${alpha(sc.color, 0.2)}`
                  }}>
                    {apt.patient_first_name[0]}{apt.patient_last_name[0]}
                  </Avatar>
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 800 }}>
                      {apt.patient_first_name} {apt.patient_last_name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      Status: <span style={{ color: sc.color, fontWeight: 700 }}>{sc.label}</span>
                    </Typography>
                  </Box>
                </Stack>
                <ArrowRight size={20} color={subtle(0.3)} />
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
