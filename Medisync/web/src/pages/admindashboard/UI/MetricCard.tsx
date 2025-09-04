import React from 'react';
import { Card, CardContent, Box, Typography } from '@mui/material';

export default function MetricCard({ title, value, subtitle, icon, color, trend, onClick }: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  trend: string;
  onClick: () => void;
}) {
  return (
    <Card
      className="border border-slate-200 hover:shadow-lg"
      sx={{ cursor: 'pointer', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: 4 } }}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ color, p: 1, borderRadius: 2, bgcolor: `${color}15` }}>{icon}</Box>
          <Typography variant="body2" sx={{ color: '#10b981', fontWeight: 500 }}>{trend}</Typography>
        </Box>
        <Typography variant="h3" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>{value}</Typography>
        <Typography variant="h6" sx={{ color: '#1e293b', mb: 1 }}>{title}</Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>{subtitle}</Typography>
      </CardContent>
    </Card>
  );
}


