import React from 'react';
import { Box, Typography } from '@mui/material';
import type { AppointmentStats } from '../brain/appointmentTypes';

/**
 * Appointment figures — one plain line (spec §4.17). The figures are
 * still buttons that filter the list, in the same order and with the same
 * filter values as the old stat cards. In calendar mode they are not
 * clickable, as before. The active figure is bold text, not a coloured card.
 */

interface Props {
  stats: AppointmentStats;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  viewMode: 'cards' | 'calendar';
}

const FIGURES = [
  { key: 'ALL', label: 'Total', value: 'total' },
  { key: 'PENDING', label: 'Pending', value: 'PENDING' },
  { key: 'APPROVED', label: 'Approved', value: 'APPROVED' },
  { key: 'COMPLETED', label: 'Done', value: 'COMPLETED' },
  { key: 'CANCELLED', label: 'Cancelled', value: 'CANCELLED' },
] as const;

export const StaffAppointmentStats: React.FC<Props> = ({
  stats, statusFilter, setStatusFilter, viewMode
}) => {
  const isCalendar = viewMode === 'calendar';

  return (
    <Box
      component="ul"
      aria-label="Appointment figures"
      sx={{
        listStyle: 'none',
        m: 0,
        mb: 3,
        p: 2,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 3,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
      }}
    >
      {FIGURES.map((item) => {
        const isActive = statusFilter === item.key && !isCalendar;
        return (
          <Box component="li" key={item.key} sx={{ display: 'flex' }}>
            <Box
              component="button"
              type="button"
              disabled={isCalendar}
              onClick={() => setStatusFilter(item.key)}
              aria-pressed={isActive}
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 1,
                p: 0,
                m: 0,
                border: 'none',
                background: 'none',
                cursor: isCalendar ? 'default' : 'pointer',
                color: isActive ? '#3b82f6' : 'text.primary',
                fontWeight: isActive ? 800 : 600,
                fontSize: '0.875rem',
                textDecoration: isActive ? 'underline' : 'none',
                textUnderlineOffset: 4,
                '&:disabled': { color: 'text.primary' },
              }}
            >
              <Typography component="span" variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {item.label}
              </Typography>
              <Typography component="span" variant="body1" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {stats[item.value]}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};
