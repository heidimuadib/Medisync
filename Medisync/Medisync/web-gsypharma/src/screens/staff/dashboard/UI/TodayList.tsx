import React from 'react';
import { Box, Typography } from '@mui/material';

/**
 * Today at the clinic — one plain list of real figures (spec §4.15).
 * Replaces the five coloured metric cards: no per-stat colour, no icons,
 * no sub-caption repeating the label. Numbers are tabular figures.
 */

interface Props {
  stats: {
    totalQueue: number;
    waiting: number;
    serving: number;
    completed: number;
    todayAppts: number;
  };
}

export const TodayList: React.FC<Props> = ({ stats }) => {
  const figures = [
    { label: 'Total queue', value: stats.totalQueue },
    { label: 'Waiting', value: stats.waiting },
    { label: 'Serving', value: stats.serving },
    { label: 'Completed', value: stats.completed },
    { label: 'Appointments', value: stats.todayAppts },
  ];

  return (
    <Box
      sx={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        px: 3,
        py: 2,
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        Today at the clinic
      </Typography>
      <Box
        component="ul"
        aria-label="Today at the clinic"
        sx={{ listStyle: 'none', m: 0, p: 0 }}
      >
        {figures.map((f) => (
          <Box
            component="li"
            key={f.label}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 2,
              py: 1,
              borderTop: '1px solid #e2e8f0',
              '&:first-of-type': { borderTop: 'none' },
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {f.label}
            </Typography>
            <Typography
              variant="body1"
              sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              {f.value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
