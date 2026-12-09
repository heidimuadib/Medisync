import React from 'react';
import { Box, Typography, Stack } from '@mui/material';

import { type QueueItem } from '../types/queue.types';

interface NextQueuePanelProps {
  nextItems: QueueItem[];
}

/** Plain Next list (spec §4.4): white surface, navy type, no tint, no glass. */
export const NextQueuePanel: React.FC<NextQueuePanelProps> = ({ nextItems }) => {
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
      <Typography variant="h5" sx={{ color: '#0f172a', fontWeight: 700, mb: 4, flexShrink: 0 }}>
        Next
      </Typography>

      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <Stack spacing={3} sx={{ height: '100%' }}>
          {nextItems.length > 0 ? (
            nextItems.map((item) => (
              <Box
                key={item.id}
                sx={{
                  bgcolor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 1,
                  p: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box>
                  <Typography variant="overline" sx={{ color: '#475569', fontWeight: 700 }}>
                    Queue Number
                  </Typography>
                  <Typography
                    variant="h3"
                    sx={{
                      color: '#0f172a',
                      fontWeight: 700,
                      fontFamily: '"Outfit", sans-serif',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.queueNumber}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="body2" sx={{ color: '#475569' }}>
                    Doctor
                  </Typography>
                  <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 600 }}>
                    {item.doctorName || 'General'}
                  </Typography>
                </Box>
              </Box>
            ))
          ) : (
            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="body1" sx={{ color: '#475569' }}>
                No patients waiting.
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  );
};
