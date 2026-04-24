import React from 'react';
import { Box, Typography, Stack } from '@mui/material';

import { type QueueItem } from '../types/queue.types';

interface NextQueuePanelProps {
  nextItems: QueueItem[];
}

export const NextQueuePanel: React.FC<NextQueuePanelProps> = ({ nextItems }) => {
  return (
    <Box
      sx={{
        bgcolor: 'rgba(59, 130, 246, 0.05)',
        border: '1px solid rgba(59, 130, 246, 0.2)',
        borderRadius: 4,
        p: 4,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}>
      <Typography
        variant="h5"
        sx={{
          color: '#3b82f6',
          fontWeight: 800,
          letterSpacing: 2,
          mb: 4,
          textTransform: 'uppercase',
          flexShrink: 0
        }}>
        Preparing Next
      </Typography>

      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <Stack spacing={3} sx={{ height: '100%' }}>
          {nextItems.length > 0 ? (
            nextItems.map((item, _index) => (
              <Box
                key={item.id}
                sx={{
                  bgcolor: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: 2,
                  p: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <Box>
                  <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                    Queue Number
                  </Typography>
                  <Typography variant="h3" sx={{ color: '#fff', fontWeight: 800, fontFamily: '"Outfit", sans-serif' }}>
                    {item.queueNumber}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Doctor
                  </Typography>
                  <Typography variant="h6" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                    {item.doctorName || 'General'}
                  </Typography>
                </Box>
              </Box>
            ))
          ) : (
            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="body1" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                No patients waiting.
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  );
};
