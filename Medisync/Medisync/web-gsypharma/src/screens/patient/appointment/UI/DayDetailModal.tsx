import React from 'react';
import { Dialog, DialogContent, Box, Typography, Stack, Avatar, IconButton, alpha, useTheme } from '@mui/material';
import { X, ArrowRight, Calendar, Clock, MapPin, Stethoscope } from 'lucide-react';
import { type Appointment, STATUS_CONFIG } from '../brain/appointment-core';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';

interface Props {
  selectedDayDetail: Appointment[] | null;
  onClose: () => void;
  isDark: boolean;
  onSelect?: (apt: Appointment) => void;
}

export const DayDetailModal: React.FC<Props> = ({ selectedDayDetail, onClose, isDark, onSelect }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  if (!selectedDayDetail || selectedDayDetail.length === 0) return null;

  // Derive the date from the first appointment
  const dateStr = selectedDayDetail[0]?.date || '';
  const formattedDate = dateStr 
    ? new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : 'Selected Day';

  return (
    <Dialog 
      open={Boolean(selectedDayDetail)} 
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
      {/* Header */}
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${subtle(0.05)}` }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Calendar size={20} color="#3b82f6" />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', lineHeight: 1.2 }}>
              {formattedDate}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
              {selectedDayDetail.length} {selectedDayDetail.length === 1 ? 'Appointment' : 'Appointments'}
            </Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, mb: 2, display: 'block', letterSpacing: 1 }}>
          SELECT AN APPOINTMENT ({selectedDayDetail.length})
        </Typography>
        
        <Stack spacing={2}>
          {selectedDayDetail.map((apt) => {
            const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
            return (
              <Box 
                key={apt.id}
                onClick={() => {
                  if (onSelect) {
                    onSelect(apt);
                    onClose();
                  }
                }}
                sx={{ 
                  p: 2.5, borderRadius: 4, bgcolor: subtle(0.03), 
                  border: `1px solid ${subtle(0.05)}`, 
                  cursor: onSelect ? 'pointer' : 'default',
                  position: 'relative', overflow: 'hidden',
                  transition: 'all 0.2s',
                  '&:hover': onSelect ? { 
                    bgcolor: alpha(sc.color, 0.05), 
                    transform: 'translateX(6px)', 
                    borderColor: sc.color 
                  } : {}
                }}
              >
                {/* Status accent bar */}
                <Box sx={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', bgcolor: sc.color }} />

                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Avatar 
                      src={apt.doctorAvatar}
                      sx={{ 
                        width: 48, height: 48, 
                        bgcolor: alpha(sc.color, 0.1), color: sc.color, 
                        fontWeight: 900, fontSize: '1rem',
                        border: `1px solid ${alpha(sc.color, 0.2)}`
                      }}
                    >
                      {apt.doctorName.replace('Dr. ', '').charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                        {apt.doctorName}
                      </Typography>
                      <Stack direction="row" spacing={1.5} sx={{ mt: 0.5 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Stethoscope size={12} /> {apt.specialization}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <MapPin size={12} /> {apt.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}
                        </Typography>
                      </Stack>
                      <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                        Status: <span style={{ color: sc.color, fontWeight: 700 }}>{sc.label}</span>
                      </Typography>
                    </Box>
                  </Stack>
                  {onSelect && <ArrowRight size={20} color={subtle(0.3)} />}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
