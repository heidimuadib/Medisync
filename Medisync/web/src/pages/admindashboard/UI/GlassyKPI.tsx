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

export default function GlassyKPI({ title, value, subtitle, color = '#0ea5e9', loading, icon, graphData, cardHeight = 140 }: GlassyKPIProps) {
  // Use default data if none provided
  const data = graphData || [10, 30, 20, 40, 25, 35, 50];
  const maxValue = Math.max(...data, 1);
  
  return (
    <Card sx={{
      borderRadius: 3,
      border: `1px solid ${color}20`,
      bgcolor: 'rgba(255,255,255,0.8)',
      backdropFilter: 'blur(10px)',
      boxShadow: `0 2px 8px ${color}15, 0 1px 3px rgba(0,0,0,0.08)`,
      height: cardHeight,
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: `0 4px 16px ${color}25, 0 2px 6px rgba(0,0,0,0.1)`,
        borderColor: `${color}40`
      }
    }}>
      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box sx={{ 
              color, 
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: `${color}15`,
              borderRadius: 2,
              p: 0.75
            }}>
              {icon || <TrendingUpIcon sx={{ fontSize: 18 }} />}
            </Box>
            <Typography variant="overline" sx={{ 
              color: '#64748b', 
              letterSpacing: 0.8, 
              fontWeight: 700,
              fontSize: '0.7rem',
              lineHeight: 1.2
            }}>
              {title}
            </Typography>
          </Box>
          {/* Modern microchart: animated sparkline/bar */}
          <Box sx={{ width: 70, height: 20, display: 'flex', alignItems: 'flex-end', gap: 0.4 }}>
            {data.slice(0, 7).map((v, i) => (
              <Box key={i} sx={{
                flex: 1,
                minHeight: 4,
                height: `${Math.max((v / maxValue) * 100, 20)}%`,
                bgcolor: color,
                borderRadius: 1.5,
                boxShadow: `0 0 6px ${color}60`,
                transition: 'height 0.4s cubic-bezier(.4,2,.6,1)',
                animation: `kpiBarAnim 1.2s ${0.1 * i}s both`
              }} />
            ))}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <Typography variant="h4" sx={{ 
              fontWeight: 800, 
              color,
              fontSize: '1.75rem',
              lineHeight: 1.2
            }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </Typography>
          </Box>
          {subtitle && (
            <Typography variant="caption" sx={{ 
              color: '#94a3b8', 
              fontSize: '0.7rem',
              fontWeight: 500
            }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {loading && (
          <Box sx={{ mt: 1.5 }}>
            <LinearProgress sx={{ borderRadius: 1, height: 4 }} />
          </Box>
        )}
      </CardContent>
      <style>{`
        @keyframes kpiBarAnim {
          0% { height: 0; opacity: 0.3; }
          80% { opacity: 1; }
          100% { opacity: 1; }
        }
      `}</style>
    </Card>
  );
}
