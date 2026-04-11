import React from 'react';
import { Box, Typography, Stack, IconButton, Tooltip, Button } from '@mui/material';
import { RefreshCw, Plus, Settings, Search, UserPlus, ClipboardList } from 'lucide-react';
import { getSubtle } from './glassStyles';

interface Props {
  currentTime: Date;
  isDark: boolean;
}

export const OperationalHeader: React.FC<Props> = ({ currentTime, isDark }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, width: '100%' }}>
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -2 }}>Operational Center</Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mt: 0.5 }}>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
             {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Typography>
          <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.secondary', opacity: 0.3 }} />
          <Typography variant="body1" sx={{ color: 'primary.main', fontWeight: 800 }}>
            {currentTime.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Typography>
        </Stack>
      </Box>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Stack direction="row" sx={{ bgcolor: subtle(0.04), p: 0.6, borderRadius: 3, display: { xs: 'none', lg: 'flex' } }}>
          <Button startIcon={<UserPlus size={18} />} sx={{ borderRadius: 2.5, fontWeight: 800, px: 2, color: 'text.primary', '&:hover': { bgcolor: subtle(0.06) } }}>
            Walk-in
          </Button>
          <Button startIcon={<Plus size={18} />} sx={{ borderRadius: 2.5, fontWeight: 800, px: 2, color: 'text.primary', '&:hover': { bgcolor: subtle(0.06) } }}>
            Appt
          </Button>
          <Button startIcon={<ClipboardList size={18} />} sx={{ borderRadius: 2.5, fontWeight: 800, px: 2, color: 'text.primary', '&:hover': { bgcolor: subtle(0.06) } }}>
            Vitals
          </Button>
        </Stack>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh Dashboard">
            <IconButton sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
              <RefreshCw size={20} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Search Patients">
            <IconButton sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
              <Search size={20} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Settings">
            <IconButton sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
              <Settings size={20} />
            </IconButton>
          </Tooltip>
        </Box>
      </Stack>
    </Stack>
  );
};
