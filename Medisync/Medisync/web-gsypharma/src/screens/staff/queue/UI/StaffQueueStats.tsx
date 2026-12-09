import React from 'react';
import { Box, Typography } from '@mui/material';

/**
 * Queue figures — one plain line (spec §4.16). The figures are still
 * buttons that filter the queue, in the same order and with the same
 * filter values as the old stat cards. The active figure is bold text,
 * not a coloured card.
 */

interface StaffQueueStatsProps {
  stats: {
    total: number;
    onQueue: number;
    arrived: number;
    nawc: number;
    done: number;
    cancelled: number;
  };
  onFilter: (status: string) => void;
  activeFilter: string;
}

const FIGURES = [
  { label: 'Total today', value: 'total', filter: 'ALL' },
  { label: 'On queue', value: 'onQueue', filter: 'ONQUEUE' },
  { label: 'Arrived', value: 'arrived', filter: 'ARRIVED' },
  { label: 'NAWC', value: 'nawc', filter: 'NAWC' },
  { label: 'Done', value: 'done', filter: 'DONE' },
  { label: 'Cancelled', value: 'cancelled', filter: 'CANCELLED_STAT' },
] as const;

export const StaffQueueStats: React.FC<StaffQueueStatsProps> = ({ stats, onFilter, activeFilter }) => {
  return (
    <Box
      component="ul"
      aria-label="Queue figures"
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
      {FIGURES.map((f) => {
        const isActive = activeFilter === f.filter;
        return (
          <Box component="li" key={f.filter} sx={{ display: 'flex' }}>
            <Box
              component="button"
              type="button"
              onClick={() => onFilter(f.filter)}
              aria-pressed={isActive}
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 1,
                p: 0,
                m: 0,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: isActive ? '#3b82f6' : 'text.primary',
                fontWeight: isActive ? 800 : 600,
                fontSize: '0.875rem',
                textDecoration: isActive ? 'underline' : 'none',
                textUnderlineOffset: 4,
              }}
            >
              <Typography component="span" variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {f.label}
              </Typography>
              <Typography component="span" variant="body1" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {stats[f.value]}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};
