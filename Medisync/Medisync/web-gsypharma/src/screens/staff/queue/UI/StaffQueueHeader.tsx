import React from 'react';
import { Box, Typography, Stack, Button, Chip } from '@mui/material';
import { RefreshCcw } from 'lucide-react';

interface StaffQueueHeaderProps {
  onRefresh: () => void;
  onAddWalkIn: () => void;
  subtle: (opacity: number) => string;
  isLoading?: boolean;
}

export const StaffQueueHeader: React.FC<StaffQueueHeaderProps> = ({ onRefresh, onAddWalkIn, subtle, isLoading }) => {
  return (
    <Box sx={{ mb: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: -0.5 }}>
            Queue Management
          </Typography>
          <Chip
            label="Live"
            size="small"
            icon={<Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#10b981', ml: 1, animation: 'pulse 2s infinite', boxShadow: '0 0 6px rgba(16,185,129,0.6)' }} />}
            sx={{
              bgcolor: 'rgba(16,185,129,0.08)',
              color: '#10b981',
              fontWeight: 700,
              fontSize: '0.7rem',
              border: '1px solid rgba(16,185,129,0.2)',
              backdropFilter: 'blur(8px)',
            }}
          />
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
          Monitor, manage, and accelerate daily clinic operations.
        </Typography>
      </Box>
      <Stack direction="row" spacing={1.5}>
        <Button
          variant="outlined"
          startIcon={<RefreshCcw size={15} style={isLoading ? { animation: 'spin 1s linear infinite' } : {}} />}
          onClick={onRefresh}
          disabled={isLoading}
          sx={{
            borderColor: subtle(0.08),
            color: 'text.secondary',
            backdropFilter: 'blur(10px)',
            transition: 'all 0.25s ease',
            '@keyframes spin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
            '&:hover': {
              borderColor: 'rgba(59,130,246,0.3)',
              bgcolor: 'rgba(59,130,246,0.06)',
              color: 'primary.main',
              boxShadow: '0 0 16px rgba(59,130,246,0.1)',
            }
          }}>
          Refresh
        </Button>
        <Button
          onClick={onAddWalkIn}
          variant="contained"
          sx={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            color: '#fff',
            fontWeight: 600,
            boxShadow: '0 4px 20px rgba(59,130,246,0.35)',
            transition: 'all 0.25s ease',
            '&:hover': {
              boxShadow: '0 6px 28px rgba(59,130,246,0.45)',
              transform: 'translateY(-1px)',
            }
          }}>
          Add Walk-in
        </Button>
      </Stack>
    </Box>
  );
};
