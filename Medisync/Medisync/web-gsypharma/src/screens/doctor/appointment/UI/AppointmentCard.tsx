import React, { memo } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import { Calendar, FileText } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';

/**
 * Appointment list row (spec §4.12) — a plain row in a list, not a card.
 * Status is plain text. The selected row gets a blue left edge.
 */

interface Props {
  apt: DoctorAppointment;
  isSelected: boolean;
  onSelect: (id: string) => void;
  isDark: boolean;
}

const AppointmentRowComponent: React.FC<Props> = ({ apt, isSelected, onSelect }) => {
  const ui = STATUS_UI_CONFIG[apt.status] || {
    label: apt.status,
    color: '#475569',
    bg: 'rgba(71,85,105,0.12)'
  };

  return (
    <Box
      component="li"
      onClick={() => onSelect(apt.id)}
      sx={{
        borderRadius: '6px',
        cursor: 'pointer',
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderLeft: isSelected ? '4px solid #3b82f6' : '1px solid #e2e8f0',
        transition: 'border-color 0.15s ease, background-color 0.15s ease',
        '&:hover': {
          borderColor: '#3b82f6',
          bgcolor: '#f8fafc',
        }
      }}
    >
      <Box sx={{ p: 2 }}>
        <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              {apt.patientName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {apt.time}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>
            {ui.label}
          </Typography>
        </Stack>

        <Stack spacing={1}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Calendar size={12} color="#475569" />
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {new Date(apt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <FileText size={12} color="#475569" />
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }} noWrap>
              {apt.reason || 'General Consultation'}
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};

export const AppointmentCard = memo(AppointmentRowComponent, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.apt.id === next.apt.id &&
         prev.apt.status === next.apt.status &&
         prev.isDark === next.isDark;
});
