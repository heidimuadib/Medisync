import React from 'react';
import { Paper, CardContent, Typography, Box, LinearProgress } from '@mui/material';
import FlagIcon from '@mui/icons-material/Flag';
import { formatPHP } from '../../../../services/currencyUtils';

const DEFAULT_TARGET = 50000;

export default function SalesTodayProgress({ salesToday, dailyTarget }: { salesToday: number; dailyTarget?: number }) {
  const target = Number(dailyTarget) || DEFAULT_TARGET;
  const pct = target > 0 ? Math.min(100, (salesToday / target) * 100) : 0;

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 5,
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(20px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.07)',
        mb: 3,
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 12px 40px rgba(31, 38, 135, 0.12)',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: '12px', bgcolor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex' }}>
              <FlagIcon sx={{ fontSize: 22 }} />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>
                Today's Sales Goal
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500 }}>
                {pct.toFixed(0)}% reached so far
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h6" sx={{ fontWeight: 900, color: '#1e293b', fontSize: '1.25rem' }}>
              {formatPHP(salesToday)}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
              of {formatPHP(target)}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ position: 'relative', pt: 1 }}>
          <LinearProgress
            variant="determinate"
            value={pct}
            sx={{
              height: 12,
              borderRadius: 6,
              bgcolor: 'rgba(226, 232, 240, 0.5)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 6,
                background: 'linear-gradient(90deg, #3b82f6 0%, #10b981 100%)',
                boxShadow: '0 0 12px rgba(16, 185, 129, 0.3)',
              },
            }}
          />
        </Box>
      </CardContent>
    </Paper>
  );
}
