import React from 'react';
import { Box, Typography } from '@mui/material';

import { type QueueItem } from '../types/queue.types';

interface NowServingPanelProps {
  currentlyServing: QueueItem | null;
}

/**
 * Ticket-style Now Serving panel (spec §4.4, §5): white paper ticket,
 * navy type, blue only for the queue number. The number is shown exactly
 * as the endpoint returned it. No red, no glow, no gradient.
 */
export const NowServingPanel: React.FC<NowServingPanelProps> = ({ currentlyServing }) => {
  return (
    <Box
      aria-live="polite"
      sx={{
        height: '100%',
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ textAlign: 'center', width: '100%', px: 4 }}>
        <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 700, mb: 4 }}>
          Now Serving
        </Typography>

        {currentlyServing ? (
          <>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '6rem', lg: '10rem' },
                fontWeight: 800,
                color: '#3b82f6',
                fontFamily: '"Outfit", sans-serif',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
                mb: 4,
              }}
            >
              {currentlyServing.queueNumber}
            </Typography>

            {(currentlyServing.roomInfo || currentlyServing.doctorName) && (
              <Box sx={{ py: 2, px: 4, borderTop: '1px dashed #cbd5e1' }}>
                <Typography variant="h5" sx={{ color: '#475569', fontWeight: 600 }}>
                  Please proceed to
                </Typography>
                <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 700, mt: 1 }}>
                  {currentlyServing.roomInfo || currentlyServing.doctorName}
                </Typography>
              </Box>
            )}
          </>
        ) : (
          <Box sx={{ py: 10 }}>
            <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 700 }}>
              No one is being served right now
            </Typography>
            <Typography variant="h6" sx={{ color: '#475569', mt: 2 }}>
              Please wait for your number to be called
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};
