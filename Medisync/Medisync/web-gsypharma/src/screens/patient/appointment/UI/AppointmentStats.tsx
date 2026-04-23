import React from 'react';
import { Stack, Box, Typography } from '@mui/material';
import { LayoutGrid, Clock, CheckCircle, Sparkles, XCircle } from 'lucide-react';
import { getSubtle } from './glassStyles.tsx';

interface Props {
  stats: any;
  isDark: boolean;
  selectedStatus: string | null;
  setSelectedStatus: (status: string | null) => void;
  viewMode: 'cards' | 'calendar';
}

export const AppointmentStats: React.FC<Props> = ({ stats, isDark, selectedStatus, setSelectedStatus, viewMode }) => {
  const isCalendar = viewMode === 'calendar';
  const subtle = (o: number) => getSubtle(isDark, o);

  const statsList = [
    { label: 'All', value: stats.total, color: '#6366f1', key: null },
    { label: 'Pending', value: stats.pending, color: '#f59e0b', key: 'PENDING' },
    { label: 'Approved', value: stats.approved, color: '#3b82f6', key: 'APPROVED' },
    { label: 'Completed', value: stats.completed, color: '#10b981', key: 'COMPLETED' },
    { label: 'Cancelled', value: stats.cancelled, color: '#ef4444', key: 'CANCELLED' },
  ];

  return (
    <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap', gap: { xs: 2, lg: 3 } }}>
      {statsList.map((s) => (
        <Box
          key={s.label}
          onClick={() => !isCalendar && setSelectedStatus(s.key)}
          sx={{
            flex: 1, p: 3, borderRadius: 5, 
            cursor: isCalendar ? 'default' : 'pointer',
            bgcolor: selectedStatus === s.key ? `${s.color}15` : subtle(0.02),
            border: `1px solid ${selectedStatus === s.key ? s.color : subtle(0.06)}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            opacity: isCalendar && selectedStatus && selectedStatus !== s.key ? 0.6 : 1,
            '&:hover': !isCalendar ? { 
              bgcolor: selectedStatus === s.key ? `${s.color}20` : subtle(0.04),
              transform: 'translateY(-4px)',
              boxShadow: `0 12px 24px ${s.color}15`
            } : {}
          }}>
          <Box>
            <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5 }}>
              {s.label}
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 900, mt: 0.5 }}>
              {String(s.value).padStart(2, '0')}
            </Typography>
          </Box>
          <Box sx={{ 
            p: { xs: 1, md: 1.5 }, borderRadius: '50%', bgcolor: `${s.color}10`, color: s.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            {s.label === 'All' && <LayoutGrid size={24} />}
            {s.label === 'Pending' && <Clock size={24} />}
            {s.label === 'Approved' && <CheckCircle size={24} />}
            {s.label === 'Completed' && <Sparkles size={24} />}
            {s.label === 'Cancelled' && <XCircle size={24} />}
          </Box>
        </Box>
      ))}
    </Stack>
  );
};
