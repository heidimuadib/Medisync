import React from 'react';
import { Box, Stack, Typography, alpha } from '@mui/material';
import { Users, Clock, CheckCircle, UserCheck, XCircle } from 'lucide-react';
import type { AppointmentStats } from '../brain/appointmentTypes';

interface Props {
  stats: AppointmentStats;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  viewMode: 'cards' | 'calendar';
  glassCard: any;
  subtle: (o: number) => string;
}

export const StaffAppointmentStats: React.FC<Props> = ({ 
  stats, statusFilter, setStatusFilter, viewMode, glassCard, subtle 
}) => {
  const isCalendar = viewMode === 'calendar';

  const statItems = [
    { key: 'ALL', label: 'Total', count: stats.total, color: '#64748b', icon: <Users size={18} />, bg: alpha('#64748b', 0.1) },
    { key: 'PENDING', label: 'Pending', count: stats.PENDING, color: '#f59e0b', icon: <Clock size={18} />, bg: alpha('#f59e0b', 0.1) },
    { key: 'APPROVED', label: 'Approved', count: stats.APPROVED, color: '#3b82f6', icon: <CheckCircle size={18} />, bg: alpha('#3b82f6', 0.1) },
    { key: 'COMPLETED', label: 'Done', count: stats.COMPLETED, color: '#10b981', icon: <UserCheck size={18} />, bg: alpha('#10b981', 0.1) },
    { key: 'CANCELLED', label: 'Cancelled', count: stats.CANCELLED, color: '#ef4444', icon: <XCircle size={18} />, bg: alpha('#ef4444', 0.1) },
  ];

  return (
    <Stack direction="row" spacing={2} sx={{ mb: 3, overflowX: 'auto', pb: 1 }}>
      {statItems.map((item) => {
        const isActive = statusFilter === item.key && !isCalendar;
        
        return (
          <Box
            key={item.key}
            onClick={isCalendar ? undefined : () => setStatusFilter(item.key)}
            sx={{
              ...glassCard,
              flex: 1, minWidth: 150, p: 2, 
              cursor: isCalendar ? 'default' : 'pointer',
              border: isActive ? `2px solid ${item.color}` : glassCard.border,
              bgcolor: isActive ? item.bg : glassCard.background,
              transition: 'all 0.3s ease',
              '&:hover': isCalendar ? {} : { transform: 'translateY(-2px)', bgcolor: alpha(item.color, 0.05) }
            }}
          >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 900, color: item.color, mb: 0.5 }}>{item.count}</Typography>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {item.label}
                </Typography>
              </Box>
              <Box sx={{ p: 1, borderRadius: 2, bgcolor: item.bg, color: item.color, display: 'flex' }}>
                {item.icon}
              </Box>
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
};
