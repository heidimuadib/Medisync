import React from 'react';
import { Stack, Box, Typography } from '@mui/material';
import { Users, Clock, CheckCircle } from 'lucide-react';
import { getSubtle } from './glassStyles';

interface Props {
  stats: { total: number, upcoming: number, completed: number };
  activeFilter: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED';
  onFilterChange: (mode: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED') => void;
  isDark: boolean;
  clickable?: boolean;
}

export const SummaryBoard: React.FC<Props> = ({ stats, activeFilter, onFilterChange, isDark, clickable = true }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  const meta: { label: string, value: number, icon: React.ReactNode, color: string, mode: 'ALL' | 'TODAY' | 'UPCOMING' | 'COMPLETED' }[] = [
    { label: 'Total Schedule', value: stats.total, icon: <Users size={22} />, color: '#6366f1', mode: 'ALL' },
    { label: 'Upcoming', value: stats.upcoming, icon: <Clock size={22} />, color: '#3b82f6', mode: 'UPCOMING' },
    { label: 'Completed Today', value: stats.completed, icon: <CheckCircle size={22} />, color: '#10b981', mode: 'COMPLETED' },
  ];

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 1.5 }}>
      {meta.map((m, _idx) => {
        const isActive = activeFilter === m.mode;

        return (
          <Box
            key={m.label}
            onClick={() => clickable && onFilterChange(m.mode)}
            sx={{
              flex: 1,
              p: 1.8,
              borderRadius: 4,
              cursor: clickable ? 'pointer' : 'default',
              bgcolor: isActive
                ? (isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)')
                : (isDark ? 'rgba(30, 41, 59, 0.4)' : 'rgba(255, 255, 255, 0.6)'),
              backdropFilter: 'blur(10px)',
              border: `1px solid ${isActive ? m.color : subtle(0.08)}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: isActive
                ? `0 15px 35px -5px ${m.color}30`
                : (isDark ? '0 10px 30px -5px rgba(0,0,0,0.3)' : '0 10px 30px -5px rgba(148, 163, 184, 0.1)'),
              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              position: 'relative',
              overflow: 'hidden',
              '&:hover': {
                transform: 'translateY(-5px)',
                bgcolor: isActive ? undefined : subtle(0.08),
                boxShadow: isDark
                  ? '0 20px 40px -10px rgba(0,0,0,0.5)'
                  : '0 20px 40px -10px rgba(148, 163, 184, 0.2)',
                '& .stat-icon': { transform: 'scale(1.1) rotate(-5deg)' },
                '& .bg-decoration': { opacity: 0.1 }
              }
            }}
          >
            {/* Decorative background shape */}
            <Box className="bg-decoration" sx={{
              position: 'absolute',
              top: -20,
              right: -20,
              width: 100,
              height: 100,
              borderRadius: '50%',
              bgcolor: m.color,
              opacity: isActive ? 0.08 : 0.03,
              transition: 'opacity 0.4s ease'
            }} />

            <Box>
              <Typography variant="caption" sx={{
                color: isActive ? m.color : 'text.secondary',
                fontWeight: 900,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                fontSize: '0.7rem',
                display: 'block',
                mb: 0.5
              }}>
                {m.label}
              </Typography>
              <Typography variant="h4" sx={{
                fontWeight: 950,
                fontFamily: 'Outfit, sans-serif',
                letterSpacing: -1,
                color: isActive ? 'text.primary' : 'text.primary'
              }}>
                {String(m.value).padStart(2, '0')}
              </Typography>
            </Box>

            <Box className="stat-icon" sx={{
              p: 1.5,
              borderRadius: 4,
              bgcolor: isActive ? m.color : `${m.color}15`,
              color: isActive ? '#fff' : m.color,
              display: 'flex',
              transition: 'all 0.4s ease',
              boxShadow: isActive ? `0 8px 16px ${m.color}40` : `0 8px 16px ${m.color}20`
            }}>
              {m.icon}
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
};
