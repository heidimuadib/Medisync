import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';

export const QueueDisplayHeader: React.FC = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        px: 4,
        py: 3,
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        bgcolor: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
      }}>
      <Box>
        <Typography
          variant="h3"
          sx={{
            fontWeight: 900,
            color: '#fff',
            fontFamily: '"Outfit", sans-serif',
            letterSpacing: 1,
            textShadow: '0 2px 10px rgba(0,0,0,0.5)',
          }}>
          GSY PHARMA / MEDISYNC
        </Typography>
        <Typography
          variant="subtitle1"
          sx={{
            color: '#3b82f6',
            fontWeight: 700,
            letterSpacing: 3,
            textTransform: 'uppercase',
          }}>
          Clinic Queue Display
        </Typography>
      </Box>

      <Box sx={{ textAlign: 'right' }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            color: '#fff',
            fontFamily: '"Outfit", sans-serif',
          }}>
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 1 }}>
          {time.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>
      </Box>
    </Box>
  );
};
