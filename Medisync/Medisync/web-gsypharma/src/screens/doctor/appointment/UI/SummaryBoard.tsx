import React from 'react';
import { Box, Typography, Button } from '@mui/material';

/**
 * Appointment summary — one plain list. The numbers are counted from
 * the fetched appointments in useDoctorAppointmentState; nothing here
 * is invented. Each row is a filter button when the board is clickable;
 * the active filter is bold with a blue edge, never a colour.
 */

interface Props {
  stats: { total: number, upcoming: number, completed: number };
  activeFilter: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED';
  onFilterChange: (mode: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED') => void;
  isDark: boolean;
  clickable?: boolean;
}

export const SummaryBoard: React.FC<Props> = ({ stats, activeFilter, onFilterChange, clickable = true }) => {
  const meta: { label: string, value: number, mode: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED' }[] = [
    { label: 'Total schedule', value: stats.total, mode: 'ALL' },
    { label: 'Upcoming', value: stats.upcoming, mode: 'UPCOMING' },
    { label: 'Completed today', value: stats.completed, mode: 'COMPLETED' },
  ];

  return (
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3, mb: 1.5 }}>
      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
        Summary
      </Typography>
      <Box component="ul" aria-label="Summary" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {meta.map((m) => {
          const isActive = activeFilter === m.mode;
          return (
            <Box
              component="li"
              key={m.label}
              sx={{ borderBottom: '1px solid #e2e8f0', '&:last-child': { borderBottom: 'none' } }}
            >
              <Button
                fullWidth
                disabled={!clickable}
                aria-pressed={clickable ? isActive : undefined}
                onClick={() => clickable && onFilterChange(m.mode)}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  py: 1,
                  px: 0.5,
                  borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent',
                  borderRadius: '6px',
                  color: 'text.primary',
                  textTransform: 'none',
                  fontWeight: isActive ? 800 : 400,
                  '&.Mui-disabled': { color: 'text.primary' },
                }}
              >
                <Typography component="span" sx={{ fontWeight: isActive ? 800 : 400 }}>
                  {m.label}
                </Typography>
                <Typography component="span" sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {m.value}
                </Typography>
              </Button>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
