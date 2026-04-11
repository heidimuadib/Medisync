import React from 'react';
import { Box, Typography, Grid, styled, alpha, Stack, TextField, MenuItem, InputAdornment, useTheme } from '@mui/material';
import { Search } from 'lucide-react';
import type { DoctorQueueStats } from '../brain/doctorQueueTypes';

const GlassCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  padding: theme.spacing(3),
}));

const SearchInput = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    backgroundColor: alpha(theme.palette.background.paper, 0.05),
    backdropFilter: 'blur(10px)',
    borderRadius: 16,
    '& fieldset': { borderColor: alpha(theme.palette.divider, 0.1) },
    '&:hover fieldset': { borderColor: alpha('#3b82f6', 0.3) },
    '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
  },
}));

const StatCard = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'activecolor',
})(({ theme, activecolor }: { theme?: any, activecolor?: string }) => ({
  flex: 1,
  padding: '1rem',
  borderRadius: 20,
  background: alpha(activecolor || (theme as any).palette.divider, 0.05),
  border: `1px solid ${alpha(activecolor || (theme as any).palette.divider, 0.1)}`,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 2,
  transition: 'all 0.2s ease',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-2px)',
    background: alpha(activecolor || (theme as any).palette.divider, 0.08),
  }
}));

const PulseDot = styled(Box)(({ color }: { color: string }) => ({
  width: 6,
  height: 6,
  borderRadius: '50%',
  backgroundColor: color,
  boxShadow: `0 0 10px ${color}`,
  animation: 'pulse 2s infinite'
}));

interface Props {
  stats: DoctorQueueStats;
  currentFilter: string;
  onFilterStatus: (status: string) => void;
  searchQuery: string;
  setSearchQuery: (s: string) => void;
  filterType: string;
  setFilterType: (t: string) => void;
}

export const DoctorQueueMetrics: React.FC<Props> = ({ 
  stats, currentFilter, onFilterStatus, searchQuery, setSearchQuery, filterType, setFilterType 
}) => {
  const theme = useTheme();
  const metrics = [
    { key: 'ALL', label: 'ALL', value: stats.all, color: '#8b5cf6' },
    { key: 'ACTIVE', label: 'ACTIVE', value: stats.active, color: '#3b82f6', pulse: true },
    { key: 'SERVING', label: 'SERVING', value: stats.serving, color: '#ef4444', pulse: true },
    { key: 'DONE', label: 'DONE', value: stats.done, color: '#10b981' },
  ];

  return (
    <GlassCard>
      <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 900, letterSpacing: 2, display: 'block', mb: 2 }}>
        LIVE STATISTICS
      </Typography>
      
      <Grid container spacing={1.5} sx={{ mb: 3 }}>
        {metrics.map((m) => (
          <Grid size={{ xs: 6 }} key={m.key}>
            <StatCard
              activecolor={m.color}
              onClick={() => onFilterStatus(currentFilter === m.key ? 'ALL' : m.key)}
              sx={{
                border: currentFilter === m.key ? `2px solid ${m.color}` : undefined,
                boxShadow: currentFilter === m.key ? `0 0 15px ${alpha(m.color, 0.1)}` : undefined,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 900, color: m.color, fontFamily: '"Outfit", sans-serif' }}>
                {m.value}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                {m.pulse && <PulseDot color={m.color} />}
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.65rem' }}>
                  {m.label}
                </Typography>
              </Stack>
            </StatCard>
          </Grid>
        ))}
      </Grid>

      <Box sx={{ pt: 2, borderTop: `1px solid ${alpha(theme.palette.divider, 0.1)}` }}>
        <Stack spacing={1.5}>
          <SearchInput
            fullWidth
            size="small"
            placeholder="Search patient..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><Search size={16} color={theme.palette.text.secondary} /></InputAdornment>,
              }
            }}
          />
          <SearchInput
            select
            fullWidth
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            size="small"
          >
            <MenuItem value="ALL">All Types</MenuItem>
            <MenuItem value="walk-in">Walk-in Only</MenuItem>
            <MenuItem value="scheduled">Scheduled Only</MenuItem>
          </SearchInput>
        </Stack>
      </Box>
    </GlassCard>
  );
};
