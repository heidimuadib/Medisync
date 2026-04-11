import React from 'react';
import { Box, Typography, Stack } from '@mui/material';

interface QueueItem {
  id: string;
  queueNumber: string;
  doctorName?: string;
  status: string;
}

interface UpcomingQueuePanelProps {
  upcomingItems: QueueItem[];
}

export const UpcomingQueuePanel: React.FC<UpcomingQueuePanelProps> = ({ upcomingItems }) => {
  return (
    <Box
      sx={{
        bgcolor: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: 4,
        p: 4,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography
          variant="h6"
          sx={{
            color: 'text.secondary',
            fontWeight: 700,
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}>
          Upcoming Waitlist
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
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
                  bgcolor: 'rgba(0,0,0,0.2)',
                  borderRadius: 2,
                  borderLeft: '3px solid rgba(255,255,255,0.1)',
                }}>
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontFamily: '"Outfit", sans-serif' }}>
                  {item.queueNumber}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {item.doctorName || 'General'}
                </Typography>
              </Box>
            ))
          ) : (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                Queue is empty.
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  );
};
