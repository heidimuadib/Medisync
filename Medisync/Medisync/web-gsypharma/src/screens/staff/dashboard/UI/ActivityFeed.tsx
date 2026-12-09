import React from 'react';
import { Box, Typography } from '@mui/material';
import { type ActivityLog } from '../brain/useStaffDashboardState';

/**
 * Clinic activity — a plain list with timestamps (spec §4.15). No pulse,
 * no coloured dots, no glow. Entries come only from the brain's real
 * queue/appointment counts; an empty feed says so honestly.
 */

interface Props {
  activities: ActivityLog[];
}

export const ActivityFeed: React.FC<Props> = ({ activities }) => {
  return (
    <Box
      sx={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        p: 3,
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        Clinic activity
      </Typography>
      {activities.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          No clinic activity yet.
        </Typography>
      ) : (
        <Box
          component="ul"
          aria-label="Clinic activity"
          sx={{ listStyle: 'none', m: 0, p: 0 }}
        >
          {activities.map((a) => (
            <Box
              component="li"
              key={a.id}
              sx={{
                py: 1,
                borderTop: '1px solid #e2e8f0',
                '&:first-of-type': { borderTop: 'none' },
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.5 }}>
                {a.message}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {a.time}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};
