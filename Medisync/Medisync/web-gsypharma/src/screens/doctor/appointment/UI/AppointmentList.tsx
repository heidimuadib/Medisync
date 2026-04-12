import React from 'react';
import { Box, Stack, Typography, Avatar, Chip, alpha } from '@mui/material';
import { Clock, User } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { getDoctorGlassStyle, getSubtle } from './glassStyles';

interface Props {
  appointments: DoctorAppointment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isDark: boolean;
}

export const AppointmentList: React.FC<Props> = ({ appointments, selectedId, onSelect, isDark }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Stack spacing={2} sx={{ flex: 1, overflowY: 'auto', pr: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 2 } }}>
      {appointments.length === 0 ? (
        <Box sx={{ p: 4, textAlign: 'center', borderRadius: 4, bgcolor: subtle(0.02), border: `1px dashed ${subtle(0.1)}` }}>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>No appointments for this date.</Typography>
        </Box>
      ) : (
        appointments.map((apt) => {
          const isSelected = selectedId === apt.id;
          const ui = STATUS_UI_CONFIG[apt.status] || { label: apt.status, color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', icon: <Clock size={14} /> };
          
          return (
          <Box
            key={apt.id}
            onClick={() => onSelect(apt.id)}
            sx={{
              p: 2, borderRadius: 4, cursor: 'pointer',
              bgcolor: isSelected ? `${ui.color}15` : subtle(0.02),
              border: `1px solid ${isSelected ? ui.color : subtle(0.06)}`,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              position: 'relative', overflow: 'hidden',
              '&:hover': { bgcolor: isSelected ? `${ui.color}20` : subtle(0.04), transform: 'translateX(4px)' }
            }}>
            {isSelected && <Box sx={{ position: 'absolute', left: 0, top: 0, width: 4, height: '100%', bgcolor: ui.color }} />}
            
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: subtle(0.05), color: 'text.primary', fontWeight: 800 }}>{apt.patientName.charAt(0)}</Avatar>
              <Box sx={{ flex: 1 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                   <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{apt.patientName}</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: ui.color, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Clock size={12} /> {apt.time}
                    </Typography>
                   </Box>
                   <Chip 
                    size="small" 
                    label={ui.label} 
                    sx={{ height: 20, fontSize: '0.65rem', fontWeight: 900, bgcolor: ui.bg, color: ui.color }} 
                  />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mt: 1, display: 'block' }}>
                  {apt.reason}
                </Typography>
              </Box>
            </Stack>
          </Box>
        );
      }))}
    </Stack>
  );
};
