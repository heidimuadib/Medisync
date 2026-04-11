import React from 'react';
import { Stack, Box, Typography } from '@mui/material';
import { Calendar, Users, Clock, CheckCircle } from 'lucide-react';
import { getSubtle } from './glassStyles';

interface Props {
  stats: { total: number, upcoming: number, completed: number };
  isDark: boolean;
}

export const SummaryBoard: React.FC<Props> = ({ stats, isDark }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  const meta = [
    { label: 'Total Schedule', value: stats.total, icon: <Users size={20} />, color: '#6366f1' },
    { label: 'Upcoming', value: stats.upcoming, icon: <Clock size={20} />, color: '#3b82f6' },
    { label: 'Completed Today', value: stats.completed, icon: <CheckCircle size={20} />, color: '#10b981' },
  ];

  return (
    <Stack direction="row" spacing={3} sx={{ mb: 4 }}>
      {meta.map(m => (
        <Box key={m.label} sx={{ 
          flex: 1, p: 2.5, borderRadius: 4, bgcolor: subtle(0.03), 
          border: `1px solid ${subtle(0.06)}`, display: 'flex', alignItems: 'center', gap: 2,
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': { bgcolor: subtle(0.05), transform: 'translateY(-2px)' }
        }}>
          <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: `${m.color}15`, color: m.color, display: 'flex' }}>
            {m.icon}
          </Box>
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: 1 }}>{m.label.toUpperCase()}</Typography>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>{String(m.value).padStart(2, '0')}</Typography>
          </Box>
        </Box>
      ))}
    </Stack>
  );
};
