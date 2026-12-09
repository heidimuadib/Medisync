import React from 'react';
import { Box, Typography, Stack, Button } from '@mui/material';
import { RefreshCw } from 'lucide-react';

/**
 * Queue header — plain heading, plain "Live" text, plain buttons
 * (spec §4.16). No pulsing chip, no gradient Add Walk-in button, no glow.
 */

interface StaffQueueHeaderProps {
  onRefresh: () => void;
  onAddWalkIn: () => void;
  isLoading?: boolean;
}

export const StaffQueueHeader: React.FC<StaffQueueHeaderProps> = ({ onRefresh, onAddWalkIn, isLoading }) => {
  return (
    <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
            Queue Management
          </Typography>
          <Typography variant="body2" sx={{ color: '#10b981', fontWeight: 700 }}>
            Live
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
          Manage the queue for today.
        </Typography>
      </Box>
      <Stack direction="row" spacing={1.5}>
        <Button
          variant="outlined"
          startIcon={<RefreshCw size={15} />}
          onClick={onRefresh}
          disabled={isLoading}
          sx={{ borderColor: '#e2e8f0', color: 'text.secondary', borderRadius: '6px' }}
        >
          {isLoading ? 'Refreshing…' : 'Refresh'}
        </Button>
        <Button
          onClick={onAddWalkIn}
          variant="contained"
          sx={{ borderRadius: '6px', fontWeight: 700 }}
        >
          Add Walk-in
        </Button>
      </Stack>
    </Box>
  );
};
