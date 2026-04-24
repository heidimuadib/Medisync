import React, { memo } from 'react';
import { Box, Typography, Avatar, Chip, alpha, Grid, Stack } from '@mui/material';
import { Clock } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';

interface Props {
  apt: DoctorAppointment;
  isSelected: boolean;
  onSelect: (id: string) => void;
  isDark: boolean;
  subtle: (o: number) => string;
}

const AppointmentCardComponent: React.FC<Props> = ({ apt, isSelected, onSelect, isDark, subtle }) => {
  const ui = STATUS_UI_CONFIG[apt.status] || { 
    label: apt.status, 
    color: '#94a3b8', 
    bg: 'rgba(148,163,184,0.12)' 
  };

  return (
    <Grid item xs={12} sm={12}>
      <Box
        onClick={() => onSelect(apt.id)}
        sx={{
          borderRadius: 5, 
          cursor: 'pointer',
          bgcolor: isSelected 
            ? (isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)') 
            : (isDark ? 'rgba(30, 41, 59, 0.5)' : 'rgba(255, 255, 255, 0.6)'),
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isSelected ? ui.color : subtle(0.1)}`,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative', 
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: isSelected 
            ? `0 15px 35px ${alpha(ui.color, 0.25)}`
            : '0 8px 32px rgba(0,0,0,0.1)',
          '&:hover': { 
            transform: 'translateY(-3px)',
            boxShadow: `0 12px 24px ${isDark ? 'rgba(0,0,0,0.4)' : 'rgba(148, 163, 184, 0.2)'}`,
            borderColor: subtle(0.25)
          }
        }}
      >
        <Box sx={{ height: 5, width: '100%', bgcolor: ui.color }} />

        <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
            <Avatar sx={{ 
              width: 48, height: 48, 
              bgcolor: alpha(ui.color, 0.1), color: ui.color, 
              fontWeight: 950, fontSize: '1.1rem',
              fontFamily: 'Outfit, sans-serif',
              border: `2px solid ${alpha(ui.color, 0.2)}`
            }}>
              {apt.patientName.charAt(0)}
            </Avatar>
            <Chip 
              size="small" 
              label={ui.label} 
              sx={{ 
                height: 20, fontSize: '0.6rem', fontWeight: 900, 
                bgcolor: ui.bg, color: ui.color, textTransform: 'uppercase', letterSpacing: 1
              }} 
            />
          </Box>

          <Typography 
            variant="subtitle1" 
            noWrap
            sx={{ fontWeight: 900, fontFamily: 'Outfit, sans-serif', fontSize: '0.95rem', mb: 0.5 }}
          >
            {apt.patientName}
          </Typography>

          <Stack direction="row" spacing={1.5} sx={{ mt: 0.5 }}>
             <Typography variant="caption" sx={{ 
               color: 'text.secondary', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 0.5,
               bgcolor: subtle(0.04), px: 1, py: 0.3, borderRadius: 1.5
             }}>
               <Clock size={10} /> {apt.time}
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Grid>
  );
};

export const AppointmentCard = memo(AppointmentCardComponent, (prev, next) => {
  return prev.isSelected === next.isSelected && 
         prev.apt.id === next.apt.id && 
         prev.apt.status === next.apt.status &&
         prev.isDark === next.isDark;
});
