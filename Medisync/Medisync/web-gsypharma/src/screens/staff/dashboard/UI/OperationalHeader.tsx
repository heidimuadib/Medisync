import React from 'react';
import { Box, Typography, Stack, IconButton, Tooltip, Button } from '@mui/material';
import { RefreshCw, Plus, Settings, Search, UserPlus, ClipboardList, Calendar, Clock, Users, MessageSquare, User } from 'lucide-react';
import { getSubtle } from './glassStyles';
import { useNavigate } from 'react-router-dom';

interface Props {
  currentTime: Date;
  isDark: boolean;
}

export const OperationalHeader: React.FC<Props> = ({ currentTime, isDark }) => {
  const subtle = (o: number) => getSubtle(isDark, o);
  const navigate = useNavigate();

  return (
    <Stack direction={{ xs: 'column', lg: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { lg: 'flex-start' }, mb: 6, width: '100%', gap: 3 }}>
      <Box>
        <Typography variant="h2" sx={{ fontWeight: 950, letterSpacing: -3, color: 'text.primary', mb: 1 }}>
          Operational Center
        </Typography>
        <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <Calendar size={18} />
            <Typography variant="body1" sx={{ fontWeight: 700 }}>
               {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </Typography>
          </Stack>
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main', opacity: 0.4 }} />
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'primary.main' }}>
            <Clock size={18} />
            <Typography variant="h6" sx={{ fontWeight: 900, fontFamily: 'monospace' }}>
              {currentTime.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </Typography>
          </Stack>
        </Stack>
      </Box>

      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Stack direction="row" sx={{ 
          bgcolor: isDark ? 'rgba(15,23,42,0.6)' : 'rgba(255,255,255,0.8)',
          p: 0.8, borderRadius: 4, 
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(148,163,184,0.2)'}`,
          display: { xs: 'none', md: 'flex' },
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}>
          <Button onClick={() => navigate('/staff/queue')} startIcon={<Users size={18} />} sx={{ borderRadius: 3, fontWeight: 900, px: 3, py: 1, color: 'text.primary', '&:hover': { bgcolor: subtle(0.08) } }}>
            Queue
          </Button>
          <Button onClick={() => navigate('/staff/appointment')} startIcon={<Plus size={18} />} sx={{ borderRadius: 3, fontWeight: 900, px: 3, py: 1, color: 'text.primary', '&:hover': { bgcolor: subtle(0.08) } }}>
            Appt
          </Button>
          <Button onClick={() => navigate('/staff/messages')} startIcon={<MessageSquare size={18} />} sx={{ borderRadius: 3, fontWeight: 900, px: 3, py: 1, color: 'text.primary', '&:hover': { bgcolor: subtle(0.08) } }}>
            Message
          </Button>
          <Button onClick={() => navigate('/staff/vitals')} startIcon={<ClipboardList size={18} />} sx={{ borderRadius: 3, fontWeight: 900, px: 3, py: 1, color: 'text.primary', '&:hover': { bgcolor: subtle(0.08) } }}>
            Vitals
          </Button>
        </Stack>

        <Stack direction="row" spacing={1}>
          <Tooltip title="My Profile">
            <IconButton 
              onClick={() => navigate('/staff/profile')}
              sx={{ 
                width: 48, height: 48,
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
                '&:hover': { bgcolor: subtle(0.1), transform: 'scale(1.05)' },
                transition: 'all 0.2s'
              }}
            >
              <User size={20} />
            </IconButton>
          </Tooltip>
      </Stack>
    </Stack>
  </Stack>
);
};
