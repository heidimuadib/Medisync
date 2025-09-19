import React from 'react';
import { Card, CardContent, Typography, Box, LinearProgress } from '@mui/material';

interface MetricStatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: string;
  loading?: boolean;
}

const MetricStatCard: React.FC<MetricStatCardProps> = ({ title, value, subtitle, color = '#3b82f6', loading }) => (
  <Card sx={{ border: '1px solid #e5e7eb', borderRadius: 3, boxShadow: 'none' }}>
    <CardContent>
      <Typography variant="overline" sx={{ color: '#64748b', letterSpacing: 1, fontWeight: 700 }}>
        {title}
      </Typography>
      {loading ? (
        <Box sx={{ mt: 2 }}>
          <LinearProgress />
        </Box>
      ) : (
        <Box sx={{ mt: 1, display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      )}
    </CardContent>
  </Card>
);

export default MetricStatCard;


