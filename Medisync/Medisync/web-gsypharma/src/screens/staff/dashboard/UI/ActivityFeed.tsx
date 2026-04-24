import React from 'react';
import { Box, Typography, Stack, alpha, useTheme } from '@mui/material';
import { Activity, Bell, Radio } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles';
import { type ActivityLog } from '../brain/useStaffDashboardState';

interface Props {
  activities: ActivityLog[];
  isDark: boolean;
}

export const ActivityFeed: React.FC<Props> = ({ activities, isDark }) => {
  const theme = useTheme();
  const glass = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'QUEUE': return '#10b981';
      case 'APPT': return '#f59e0b';
      case 'SYSTEM': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  return (
    <Box sx={{ 
      background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
      borderRadius: 6,
      p: 3, 
      height: { lg: 'calc(100vh - 380px)' },
      display: 'flex',
      flexDirection: 'column',
      boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.3)' : '0 20px 40px rgba(148, 163, 184, 0.08)',
      overflow: 'hidden'
    }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box sx={{ 
            width: 8, height: 8, borderRadius: '50%', bgcolor: '#ef4444', 
            animation: 'pulse 2s infinite ease-in-out'
          }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 950, letterSpacing: -0.5 }}>Clinic Activity</Typography>
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 900, color: 'text.secondary', letterSpacing: 1, fontSize: '0.6rem' }}>LIVE</Typography>
      </Stack>

      <Stack spacing={2.5} sx={{ 
        flex: 1, 
        overflowY: 'auto', 
        pr: 1,
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 10 }
      }}>
        {activities.map((a, i) => (
          <Stack key={a.id} direction="row" spacing={2.5} sx={{ position: 'relative' }}>
            <Box sx={{ 
              width: 12, height: 12, borderRadius: '50%', 
              bgcolor: alpha(getTypeColor(a.type), 0.2), 
              border: `2px solid ${getTypeColor(a.type)}`,
              mt: 0.5, flexShrink: 0,
              boxShadow: `0 0 12px ${alpha(getTypeColor(a.type), 0.4)}` 
            }} />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 800, lineHeight: 1.5, color: 'text.primary', mb: 0.5 }}>
                {a.message}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 1 }}>
                {a.time} • <Box component="span" sx={{ color: getTypeColor(a.type), fontWeight: 900 }}>{a.type}</Box>
              </Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
      
      <Box sx={{ 
        mt: 4, p: 2.5, borderRadius: 4, 
        bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', 
        border: `1px solid ${subtle(0.05)}`,
        display: 'flex', alignItems: 'center', gap: 2
      }}>
        <Bell size={18} style={{ color: alpha(theme.palette.primary.main, 0.6) }} />
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
          Systems operations stable
        </Typography>
      </Box>

      <style>
        {`
          @keyframes pulse {
            0% { transform: scale(0.95); opacity: 0.5; }
            50% { transform: scale(1); opacity: 1; }
            100% { transform: scale(0.95); opacity: 0.5; }
          }
          .live-pulse { animation: pulse 2s infinite ease-in-out; }
        `}
      </style>
    </Box>
  );
};
