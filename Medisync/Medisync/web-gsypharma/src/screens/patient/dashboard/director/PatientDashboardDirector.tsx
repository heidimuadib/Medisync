import React from 'react';
import { Box, Typography, Stack, useTheme } from '@mui/material';

// Brain
import { usePatientDashboardState } from '../brain/usePatientDashboardState';

// UI
import {
  WelcomeHero,
  QueueStatusPanel,
  UpcomingAppointmentCard,
} from '../UI/DashboardComponents';
import { HealthTipsCard } from '../UI/HealthTipsCard';

export const PatientDashboardDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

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
      position: 'relative',
      overflowX: 'hidden',
      boxSizing: 'border-box'
    }}>
      {/* Ambient glowing background for premium dark mode */}
      {isDark && (
        <>
          <Box sx={{ position: 'fixed', top: '-10%', left: '-10%', width: '60%', height: '60%', background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 60%)', pointerEvents: 'none', zIndex: -1 }} />
          <Box sx={{ position: 'fixed', bottom: '-10%', right: '-10%', width: '50%', height: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, transparent 60%)', pointerEvents: 'none', zIndex: -1 }} />
        </>
      )}

      <Box sx={{ maxWidth: 1300, mx: 'auto', width: '100%' }}>
        {/* 1. Welcome Hero */}
        <WelcomeHero
          user={state.user}
          greeting={state.greeting}
          currentDate={state.currentDate}
          isDark={isDark}
          onNotificationsClick={actions.handleNotifications}
          notifications={state.messages}
        />

        {/* 2. Health Tips */}
        <HealthTipsCard isDark={isDark} />

        {/* 3. Dashboard Items (Single Column Flow matching Mobile) */}
        <Stack sx={{ gap: 4, width: '100%' }}>

          {/* Live Queue Box */}
          <Box>
            <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
              CURRENT QUEUE STATUS
            </Typography>
            <QueueStatusPanel queue={state.queue} isDark={isDark} actions={actions} />
          </Box>

          {/* Upcoming Appointment */}
          <Box>
            <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
              UPCOMING APPOINTMENTS
            </Typography>
            <UpcomingAppointmentCard appointment={state.nextAppointment} isDark={isDark} actions={actions} />
          </Box>

        </Stack>
      </Box>
    </Box>
  );
};

export default PatientDashboardDirector;
