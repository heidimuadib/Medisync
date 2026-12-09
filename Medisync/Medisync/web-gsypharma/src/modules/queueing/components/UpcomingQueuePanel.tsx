import React from 'react';
import { Box, Typography, Stack } from '@mui/material';

import { type QueueItem } from '../types/queue.types';

interface UpcomingQueuePanelProps {
  upcomingItems: QueueItem[];
}

/** Plain Upcoming list (spec §4.4): white surface, navy type, rows divided by hairlines. */
export const UpcomingQueuePanel: React.FC<UpcomingQueuePanelProps> = ({ upcomingItems }) => {
  return (
    <Box
      sx={{
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 1,
        p: 4,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 700 }}>
          Upcoming
        </Typography>
        <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
          {upcomingItems.length} Waiting
        </Typography>
      </Box>

      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <Stack spacing={2}>
          {upcomingItems.length > 0 ? (
            upcomingItems.slice(0, 8).map((item) => (
              <Box
                key={item.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 2,
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    color: '#0f172a',
                    fontWeight: 700,
                    fontFamily: '"Outfit", sans-serif',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {item.queueNumber}
                </Typography>
                <Typography variant="body2" sx={{ color: '#475569' }}>
                  {item.doctorName || 'General'}
                </Typography>
              </Box>
            ))
          ) : (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: '#475569' }}>
                No one else is waiting.
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  );
};
