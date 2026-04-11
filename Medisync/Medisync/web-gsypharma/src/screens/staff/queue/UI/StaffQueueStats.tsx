import React from 'react';
import { Box, Typography, Stack } from '@mui/material';
import { Users, Clock, UserCheck, CheckCircle, SkipForward, X } from 'lucide-react';

interface StaffQueueStatsProps {
  stats: {
    total: number;
    onQueue: number;
    arrived: number;
    nawc: number;
    done: number;
    cancelled: number;
  };
  onFilter: (status: string) => void;
  activeFilter: string;
  glassCard: any;
  glassCardHover: any;
  subtle: (opacity: number) => string;
}

const StatCard = ({ label, value, color, icon: Icon, glassCard, glassCardHover, onClick, isActive }: any) => (
  <Box
    onClick={onClick}
    sx={{
      flex: 1,
      minWidth: 120,
      p: 2.5,
      ...glassCard,
      border: isActive ? `2px solid ${color}` : glassCard.border,
      transform: isActive ? 'scale(1.02)' : 'none',
      transition: 'all 0.2s ease-in-out',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.2,
      cursor: 'pointer',
      '&:hover': {
        ...glassCardHover,
        transform: 'translateY(-4px)',
        borderColor: color,
      }
    }}>
    <Box sx={{
      color,
      p: 1,
      borderRadius: 2,
      bgcolor: `${color}12`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon size={20} />
    </Box>
    <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1 }}>{value}</Typography>
    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 0.5, fontSize: '0.65rem', textTransform: 'uppercase' }}>{label}</Typography>
  </Box>
);

export const StaffQueueStats: React.FC<StaffQueueStatsProps> = ({ stats, onFilter, activeFilter, glassCard, glassCardHover, subtle }) => {
  return (
    <Stack direction="row" spacing={2} sx={{
      mb: 5, overflowX: 'auto', pb: 1,
      '&::-webkit-scrollbar': { height: 4 },
      '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.08), borderRadius: 2 },
    }}>
      <StatCard label="Total Today" value={stats.total} color="#94a3b8" icon={Users} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('ALL')} isActive={activeFilter === 'ALL'} />
      <StatCard label="ON QUEUE" value={stats.onQueue} color="#f59e0b" icon={Clock} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('ONQUEUE')} isActive={activeFilter === 'ONQUEUE'} />
      <StatCard label="Arrived" value={stats.arrived} color="#3b82f6" icon={UserCheck} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('ARRIVED')} isActive={activeFilter === 'ARRIVED'} />
      <StatCard label="NAWC" value={stats.nawc} color="#64748b" icon={SkipForward} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('NAWC')} isActive={activeFilter === 'NAWC'} />
      <StatCard label="Done" value={stats.done} color="#10b981" icon={CheckCircle} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('DONE')} isActive={activeFilter === 'DONE'} />
      <StatCard label="Cancelled" value={stats.cancelled} color="#ef4444" icon={X} glassCard={glassCard} glassCardHover={glassCardHover} onClick={() => onFilter('CANCELLED_STAT')} isActive={activeFilter === 'CANCELLED_STAT'} />
    </Stack>
  );
};
