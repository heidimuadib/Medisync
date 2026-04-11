import React from 'react';
import { Box, Typography } from '@mui/material';

interface QueueItem {
  id: string;
  queueNumber: string;
  doctorName?: string;
  roomInfo?: string;
}

interface NowServingPanelProps {
  currentlyServing: QueueItem | null;
}

export const NowServingPanel: React.FC<NowServingPanelProps> = ({ currentlyServing }) => {
  return (
    <Box
      sx={{
        height: '100%',
        bgcolor: 'rgba(239, 68, 68, 0.05)',
        border: '2px solid rgba(239, 68, 68, 0.2)',
        borderRadius: 4,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 0 40px rgba(239, 68, 68, 0.1)',
      }}>
      {/* Background glow */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80%',
          height: '80%',
          background: 'radial-gradient(circle, rgba(239,68,68,0.15) 0%, rgba(0,0,0,0) 70%)',
          zIndex: 0,
        }}
      />

      <Box sx={{ position: 'relative', zIndex: 1, textAlign: 'center', width: '100%', px: 4 }}>
        <Typography
          variant="h4"
          sx={{
            color: '#ef4444',
            fontWeight: 800,
            letterSpacing: 4,
            mb: 4,
            textTransform: 'uppercase',
          }}>
          Now Serving
        </Typography>

        {currentlyServing ? (
          <>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '6rem', lg: '10rem' },
                fontWeight: 900,
                color: '#fff',
                fontFamily: '"Outfit", sans-serif',
                lineHeight: 1,
                mb: 4,
                textShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
              }}>
              {currentlyServing.queueNumber}
            </Typography>

            <Box
              sx={{
                bgcolor: 'rgba(0, 0, 0, 0.4)',
                py: 2,
                px: 4,
                borderRadius: 3,
                display: 'inline-block',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}>
              <Typography variant="h5" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                Please proceed to
              </Typography>
              <Typography variant="h4" sx={{ color: '#fff', fontWeight: 800, mt: 1 }}>
                {currentlyServing.roomInfo || currentlyServing.doctorName || 'Doctor\'s Clinic'}
              </Typography>
            </Box>
          </>
        ) : (
          <Box sx={{ py: 10 }}>
            <Typography variant="h2" sx={{ color: 'rgba(255, 255, 255, 0.2)', fontWeight: 800 }}>
              WAITING
            </Typography>
            <Typography variant="h6" sx={{ color: 'rgba(255, 255, 255, 0.4)', mt: 2 }}>
              Please wait for your number to be called
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};
