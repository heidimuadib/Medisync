import React from 'react';
import { Box, Typography, Stack, Button } from '@mui/material';

// Brain
import { usePatientDashboardState } from '../brain/usePatientDashboardState';

// UI
import {
  GreetingBar,
  NextAppointmentRow,
} from '../UI/DashboardComponents';
import { QueueTicket } from '../../../landing/QueueTicket';

export const PatientDashboardDirector: React.FC = () => {
  const state = usePatientDashboardState();

  const actions = {
    handleJoinQueue: state.handleJoinQueue,
    handleBookAppointment: state.handleBookAppointment,
    handleViewAppointment: state.handleViewAppointment,
    handleNotifications: state.handleNotifications,
  };

  return (
    <Box sx={{
      p: { xs: 1, md: 4 },
      maxWidth: 1400,
      mx: 'auto',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      boxSizing: 'border-box'
    }}>
      <Box sx={{ maxWidth: 1300, mx: 'auto', width: '100%' }}>
        <GreetingBar
          user={state.user}
          greeting={state.greeting}
          currentDate={state.currentDate}
          onNotificationsClick={actions.handleNotifications}
          notifications={state.messages}
        />

        <Stack sx={{ gap: 3, width: '100%' }}>

          {/* Live Queue — the shared ticket (spec §5) */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.5 }}>
              Queue status
            </Typography>
            <QueueTicket />
            <Button
              variant="contained"
              onClick={actions.handleJoinQueue}
              sx={{
                mt: 2,
                py: 1.5,
                px: 4,
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: 16,
                bgcolor: '#3b82f6',
                '&:hover': { bgcolor: '#2563eb' },
                boxShadow: 'none'
              }}
            >
              {state.queue?.active ? 'View Ticket' : 'Join Queue'}
            </Button>
          </Box>

          {/* Next Appointment — a plain list row, no status pill */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.5 }}>
              Next appointment
            </Typography>
            <NextAppointmentRow appointment={state.nextAppointment} actions={actions} />
          </Box>

        </Stack>
      </Box>
    </Box>
  );
};

export default PatientDashboardDirector;
