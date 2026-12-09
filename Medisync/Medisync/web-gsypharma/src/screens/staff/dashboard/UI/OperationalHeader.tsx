import React from 'react';
import { Box, Typography, Stack, IconButton, Tooltip, Button } from '@mui/material';
import { Plus, Calendar, Clock, Users, MessageSquare, ClipboardList, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Operational header — plain heading, date and time, and the four
 * navigation buttons in the same order as before (spec §4.15). No glass
 * pill, no hover scale, no transition-all.
 */

interface Props {
  currentTime: Date;
}

export const OperationalHeader: React.FC<Props> = ({ currentTime }) => {
  const navigate = useNavigate();

  return (
    <Stack direction={{ xs: 'column', lg: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { lg: 'flex-start' }, mb: 3, width: '100%', gap: 2 }}>
      <Box>
        <Typography variant="h2" sx={{ fontWeight: 800, color: 'text.primary', mb: 1 }}>
          Operational Center
        </Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <Calendar size={18} />
            <Typography variant="body1" sx={{ fontWeight: 700 }}>
              {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'primary.main' }}>
            <Clock size={18} />
            <Typography variant="h6" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
              {currentTime.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </Typography>
          </Stack>
        </Stack>
      </Box>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button onClick={() => navigate('/staff/queue')} startIcon={<Users size={18} />} sx={{ borderRadius: '6px', fontWeight: 700, color: 'text.primary' }}>
          Queue
        </Button>
        <Button onClick={() => navigate('/staff/appointment')} startIcon={<Plus size={18} />} sx={{ borderRadius: '6px', fontWeight: 700, color: 'text.primary' }}>
          Appt
        </Button>
        <Button onClick={() => navigate('/staff/messages')} startIcon={<MessageSquare size={18} />} sx={{ borderRadius: '6px', fontWeight: 700, color: 'text.primary' }}>
          Message
        </Button>
        <Button onClick={() => navigate('/staff/vitals')} startIcon={<ClipboardList size={18} />} sx={{ borderRadius: '6px', fontWeight: 700, color: 'text.primary' }}>
          Vitals
        </Button>
        <Tooltip title="My Profile">
          <IconButton
            onClick={() => navigate('/staff/profile')}
            aria-label="My Profile"
            sx={{
              width: 48,
              height: 48,
              bgcolor: '#f8fafc',
              border: '1px solid #e2e8f0',
            }}
          >
            <User size={20} />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
};
