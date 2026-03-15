import React from 'react';
import { Card, CardContent, Typography, Box, LinearProgress } from '@mui/material';
import FlagIcon from '@mui/icons-material/Flag';

const DEFAULT_TARGET = 500;

export default function SalesTodayProgress({ salesToday, dailyTarget }: { salesToday: number; dailyTarget?: number }) {
  const target = Number(dailyTarget) || DEFAULT_TARGET;
  const pct = target > 0 ? Math.min(100, (salesToday / target) * 100) : 0;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '16px',
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.06) 0%, rgba(16, 185, 129, 0.06) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.15)',
        mb: 2,
      }}
    >
      <CardContent sx={{ py: 2, px: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <FlagIcon sx={{ color: '#3b82f6', fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e293b' }}>
            Today&apos;s Target
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
            ₱{Number(salesToday).toLocaleString()}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>/ ₱{target.toLocaleString()}</Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={pct}
          sx={{
            height: 10,
            borderRadius: 5,
            bgcolor: 'rgba(226, 232, 240, 0.8)',
            '& .MuiLinearProgress-bar': {
              borderRadius: 5,
              background: 'linear-gradient(90deg, #3b82f6 0%, #10b981 100%)',
            },
          }}
        />
        <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
          {pct.toFixed(0)}% of daily target
        </Typography>
      </CardContent>
    </Card>
  );
}
