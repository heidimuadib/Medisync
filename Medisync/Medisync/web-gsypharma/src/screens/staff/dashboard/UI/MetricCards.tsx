import React from 'react';
import { Grid, Box, Typography, Stack, alpha } from '@mui/material';
import { Users, UserCheck, PlayCircle, CheckCheck, Calendar, Clock } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles';

interface Props {
  stats: {
    totalQueue: number;
    waiting: number;
    serving: number;
    completed: number;
    todayAppts: number;
  };
  isDark: boolean;
}

export const MetricCards: React.FC<Props> = ({ stats, isDark }) => {
  const glass = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  const metrics = [
    { label: 'Total Queue', value: stats.totalQueue, icon: Users, color: '#3b82f6', sub: 'Today' },
    { label: 'Waiting', value: stats.waiting, icon: Clock, color: '#f59e0b', sub: 'Patients' },
    { label: 'Serving', value: stats.serving, icon: PlayCircle, color: '#10b981', sub: 'Clinical' },
    { label: 'Completed', value: stats.completed, icon: CheckCheck, color: '#6366f1', sub: 'Sessions' },
    { label: 'Appointments', value: stats.todayAppts, icon: Calendar, color: '#ec4899', sub: 'Scheduled' },
  ];

  return (
    <Grid container spacing={3}>
      {metrics.map((m, i) => (
        <Grid xs={12} sm={6} md={2.4} key={i}>
          <Box sx={{ 
            background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
            borderRadius: 5,
            boxShadow: isDark 
              ? '0 8px 32px rgba(0,0,0,0.3)' 
              : '0 8px 32px rgba(148, 163, 184, 0.08)',
            p: 3, height: '100%',
            transition: 'transform 0.3s ease, box-shadow 0.3s ease',
            '&:hover': { transform: 'translateY(-4px)', boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.6)' : '0 12px 40px rgba(0,0,0,0.08)' }
          }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box sx={{ 
                p: 1.2, borderRadius: 2.5, 
                bgcolor: alpha(m.color, 0.1), color: m.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <m.icon size={22} />
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
                {m.sub}
              </Typography>
            </Stack>
            <Typography variant="h3" sx={{ fontWeight: 900, mb: 0.5 }}>{m.value}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{m.label}</Typography>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
};

