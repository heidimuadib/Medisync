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
        borderBottom: '1px solid #e2e8f0',
        bgcolor: '#ffffff',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box
          component="img"
          src="/gsypharma_logo.png"
          alt="GSY Pharma Logo"
          sx={{ height: 40, width: 40, objectFit: 'contain', flexShrink: 0 }}
        />
        <Box>
          <Typography
            variant="h3"
            sx={{ fontWeight: 800, color: '#0f172a', fontFamily: '"Outfit", sans-serif' }}
          >
            GSY Pharma Clinic
          </Typography>
          <Typography variant="subtitle1" sx={{ color: '#475569', fontWeight: 600 }}>
            Clinic Queue Display
          </Typography>
        </Box>
      </Box>

      <Box sx={{ textAlign: 'right' }}>
        <Typography
          variant="h4"
          sx={{ fontWeight: 700, color: '#0f172a', fontFamily: '"Outfit", sans-serif' }}
        >
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </Typography>
        <Typography variant="body1" sx={{ color: '#475569', fontWeight: 600 }}>
          {time.toLocaleDateString([], {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Typography>
      </Box>
    </Box>
  );
};
