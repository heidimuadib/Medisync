import React from 'react';
import { Card, CardContent, Box, Typography, CircularProgress } from '@mui/material';

interface HealthScoreProps {
  score: number; // 0-100
}

export default function HealthScore({ score }: HealthScoreProps) {
  const normalized = Math.max(0, Math.min(100, score));
  return (
    <Card sx={{
      borderRadius: 4,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(18px)',
      boxShadow: '0 12px 40px rgba(59,130,246,0.25)'
    }}>
      <CardContent>
        <Typography variant="overline" sx={{ fontWeight: 800, color: '#0f172a' }}>Inventory Health Score</Typography>
        <Box sx={{ position: 'relative', display: 'inline-flex', mt: 1 }}>
          <CircularProgress variant="determinate" value={normalized} size={120} thickness={5} sx={{ color: '#3b82f6', filter: 'drop-shadow(0 0 8px #3b82f6)' }} />
          <Box sx={{
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Typography variant="h5" component="div" sx={{ fontWeight: 900, color: '#0f172a' }}>
              {`${Math.round(normalized)}%`}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}


