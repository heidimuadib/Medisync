import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface DonutChartProps {
  data: { label: string; value: number; color?: string }[];
}

// Minimal, lightweight donut using pure CSS conic-gradient (no heavy libs)
export default function DonutChart({ data }: DonutChartProps) {
  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
  let current = 0;
  const segments = data.map((d, i) => {
    const pct = ((d.value || 0) / total) * 100;
    const start = current;
    const end = current + pct;
    current = end;
    const color = d.color || ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'][i % 5];
    return `${color} ${start}% ${end}%`;
  }).join(', ');

  return (
    <Card sx={{ borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', bgcolor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(18px)', boxShadow: '0 12px 40px rgba(59,130,246,0.25)' }}>
      <CardContent>
        <Typography variant="overline" sx={{ fontWeight: 800, color: '#0f172a' }}>Category Breakdown</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
          <Box sx={{
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: `conic-gradient(${segments})`,
            boxShadow: '0 0 24px rgba(59,130,246,0.35)',
            position: 'relative'
          }}>
            <Box sx={{
              position: 'absolute',
              top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
              width: 84, height: 84, borderRadius: '50%',
              bgcolor: 'rgba(255,255,255,0.8)',
              backdropFilter: 'blur(10px)'
            }} />
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {data.map((d, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: d.color || ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'][i % 5] }} />
                <Typography variant="body2" sx={{ color: '#0f172a' }}>{d.label}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}


