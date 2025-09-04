import React from 'react';
import { Card, CardContent, Box, Typography, Button } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';

export default function ActionAlert({ title, message, severity, actionLabel, onClick }: {
  title: string;
  message: string;
  severity: 'warning' | 'error' | 'info';
  actionLabel: string;
  onClick: () => void;
}) {
  return (
    <Card
      className={severity === 'warning' ? 'bg-amber-100 border border-amber-500' : 'bg-red-100 border border-red-500'}
      sx={{ cursor: 'pointer', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 } }}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <WarningIcon sx={{ color: '#f59e0b', fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#92400e' }}>{title}</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: '#92400e', mb: 3 }}>{message}</Typography>
        <Button variant="contained" size="small" sx={{ bgcolor: '#f59e0b', color: 'white', '&:hover': { bgcolor: '#d97706' } }}>
          {actionLabel}
        </Button>
      </CardContent>
    </Card>
  );
}


