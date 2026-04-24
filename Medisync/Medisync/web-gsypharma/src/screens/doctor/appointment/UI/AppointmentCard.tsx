import React, { memo } from 'react';
import { Box, Typography, Avatar, Chip, alpha, Stack, Grid } from '@mui/material';
import { Clock, Calendar, FileText } from 'lucide-react';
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
    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
      <Box
        onClick={() => onSelect(apt.id)}
        sx={{
          borderRadius: 4, 
          cursor: 'pointer',
          bgcolor: isSelected 
            ? (isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.08)') 
            : (isDark ? 'rgba(30, 41, 59, 0.4)' : 'rgba(255, 255, 255, 0.6)'),
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isSelected ? ui.color : subtle(0.1)}`,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative', 
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: isSelected 
            ? `0 12px 24px ${alpha(ui.color, 0.2)}`
            : '0 4px 12px rgba(0,0,0,0.05)',
          '&:hover': { 
            transform: 'translateY(-2px)',
            borderColor: alpha(ui.color, 0.4),
            boxShadow: `0 8px 20px ${isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.1)'}`
          }
        }}
      >
        <Box sx={{ height: 4, width: '100%', bgcolor: ui.color }} />

        <Box sx={{ p: 2 }}>
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar sx={{ 
                width: 40, height: 40, 
                bgcolor: alpha(ui.color, 0.1), color: ui.color, 
                fontWeight: 900, fontSize: '0.9rem',
                fontFamily: 'Outfit, sans-serif',
                border: `1px solid ${alpha(ui.color, 0.2)}`
              }}>
                {apt.patientName.charAt(0)}
              </Avatar>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                  {apt.patientName}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {apt.time}
                </Typography>
              </Box>
            </Stack>
            <Chip 
              size="small" 
              label={ui.label} 
              sx={{ 
                height: 18, fontSize: '0.6rem', fontWeight: 900, 
                bgcolor: ui.bg, color: ui.color, textTransform: 'uppercase', letterSpacing: 0.5
              }} 
            />
          </Stack>

          <Stack spacing={1}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Calendar size={12} color={subtle(0.4)} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {new Date(apt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FileText size={12} color={subtle(0.4)} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }} noWrap>
                {apt.reason || 'General Consultation'}
              </Typography>
            </Box>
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
