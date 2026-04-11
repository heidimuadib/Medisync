import React from 'react';
import { Box, Typography, Stack, alpha } from '@mui/material';
import { Activity, Bell, Radio } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles';
import { type ActivityLog } from '../brain/useStaffDashboardState';

interface Props {
  activities: ActivityLog[];
  isDark: boolean;
}

export const ActivityFeed: React.FC<Props> = ({ activities, isDark }) => {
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
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
      borderRadius: 5,
      p: 3, height: '100%' 
    }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Radio size={20} color="#ef4444" className="live-pulse" />
          <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>Clinic Activity</Typography>
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>LIVE</Typography>
      </Stack>

      <Stack spacing={2.5}>
        {activities.map((a, i) => (
          <Stack key={a.id} direction="row" spacing={2} sx={{ position: 'relative' }}>
            <Box sx={{ 
              width: 8, height: 8, borderRadius: '50%', bgcolor: getTypeColor(a.type), mt: 0.8,
              boxShadow: `0 0 10px ${getTypeColor(a.type)}` 
            }} />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.4, color: 'text.primary' }}>
                {a.message}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {a.time} • {a.type}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
      
      <Box sx={{ mt: 4, p: 2, borderRadius: 3, bgcolor: subtle(0.04), border: `1px solid ${subtle(0.06)}` }}>
        <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary', fontWeight: 700 }}>
          <Bell size={14} /> Systems operations stable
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
