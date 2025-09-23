import React from 'react';
import { Card, CardContent, Box, Typography, LinearProgress } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

interface GlassyKPIProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: string;
  loading?: boolean;
  icon?: React.ReactNode;
}

export default function GlassyKPI({ title, value, subtitle, color = '#3b82f6', loading, icon }: GlassyKPIProps) {
  return (
    <Card sx={{
      borderRadius: 4,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(18px)',
      boxShadow: '0 12px 40px rgba(59,130,246,0.25)'
    }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box sx={{ color }}>
              {icon || <TrendingUpIcon />}
            </Box>
            <Typography variant="overline" sx={{ color: '#0f172a', letterSpacing: 1, fontWeight: 800 }}>
              {title}
            </Typography>
          </Box>
          {/* microchart placeholder */}
          <Box sx={{ width: 80, height: 24, borderRadius: 2, background: `linear-gradient(90deg, ${color}33, transparent)` }} />
        </Box>
        <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 900, color }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {loading && (
          <Box sx={{ mt: 2 }}>
            <LinearProgress />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}


