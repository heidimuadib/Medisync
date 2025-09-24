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
  graphData?: number[]; // New prop for sparkline/bar data
  cardHeight?: number; // Optional fixed card height
}

export default function GlassyKPI({ title, value, subtitle, color = '#3b82f6', loading, icon, graphData, cardHeight = 140 }: GlassyKPIProps) {
  // Use default data if none provided
  const data = graphData || [10, 30, 20, 40, 25, 35, 50];
  return (
    <Card sx={{
      borderRadius: 4,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(18px)',
      boxShadow: '0 12px 40px rgba(59,130,246,0.25)',
      height: cardHeight
    }}>
      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box sx={{ color }}>
              {icon || <TrendingUpIcon />}
            </Box>
            <Typography variant="overline" sx={{ color: '#0f172a', letterSpacing: 1, fontWeight: 800 }}>
              {title}
            </Typography>
          </Box>
          {/* Futuristic microchart: animated sparkline/bar */}
          <Box sx={{ width: 80, height: 24, display: 'flex', alignItems: 'flex-end', gap: 0.5 }}>
            {data.map((v, i) => (
              <Box key={i} sx={{
                width: 8,
                height: `${v * 0.4}px`,
                bgcolor: color,
                borderRadius: 2,
                boxShadow: `0 0 8px ${color}99`,
                transition: 'height 0.4s cubic-bezier(.4,2,.6,1)',
                animation: `kpiBarAnim 1.2s ${0.1 * i}s both`
              }} />
            ))}
          </Box>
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
      <style>{`
        @keyframes kpiBarAnim {
          0% { height: 0; opacity: 0.5; }
          80% { opacity: 1; }
          100% { opacity: 1; }
        }
      `}</style>
    </Card>
  );
}


