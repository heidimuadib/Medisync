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
    <Box sx={{ 
      display: 'grid',
      gridTemplateColumns: {
        xs: '1fr',
        sm: 'repeat(2, 1fr)',
        md: 'repeat(3, 1fr)',
        lg: 'repeat(5, 1fr)'
      },
      gap: 3
    }}>
      {metrics.map((m, i) => (
        <Box key={i} sx={{ 
          background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
          borderRadius: 6,
          p: 3,
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: 'default',
          '&:hover': { 
            transform: 'translateY(-6px)', 
            boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.5)' : '0 20px 40px rgba(148, 163, 184, 0.15)',
            borderColor: alpha(m.color, 0.3)
          },
          '&::before': {
            content: '""',
            position: 'absolute', top: 0, left: 0, width: '100%', height: '4px',
            background: `linear-gradient(90deg, transparent, ${m.color}, transparent)`,
            opacity: 0, transition: 'opacity 0.3s'
          },
          '&:hover::before': { opacity: 1 }
        }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
            <Box sx={{ 
              p: 1.5, borderRadius: 3, 
              bgcolor: alpha(m.color, 0.1), color: m.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 8px 16px ${alpha(m.color, 0.15)}`
            }}>
              <m.icon size={20} />
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1.5, opacity: 0.7 }}>
              {m.sub}
            </Typography>
          </Stack>
          <Typography variant="h3" sx={{ fontWeight: 950, mb: 0.5, letterSpacing: -1, color: 'text.primary' }}>
            {m.value}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, opacity: 0.8 }}>
            {m.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

