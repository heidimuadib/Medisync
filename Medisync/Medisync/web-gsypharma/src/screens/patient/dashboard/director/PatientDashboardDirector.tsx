import React from 'react';
import { Box, Typography, Stack, Grid, useTheme } from '@mui/material';

// Brain
import { usePatientDashboardState } from '../brain/usePatientDashboardState';

// UI
import {
  WelcomeHero,
  SummaryCards,
  QueueStatusPanel,
  UpcomingAppointmentCard,
  RecentActivityList,
  MessagesPreviewCards,
  QuickActionsMenu,
} from '../UI/DashboardComponents';

export const PatientDashboardDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const state = usePatientDashboardState();

  const actions = {
    handleJoinQueue: state.handleJoinQueue,
    handleBookAppointment: state.handleBookAppointment,
    handleViewMessages: state.handleViewMessages,
    handleViewProfile: state.handleViewProfile,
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

      {/* 1. Welcome Hero */}
      <WelcomeHero 
        user={state.user} 
        greeting={state.greeting} 
        currentDate={state.currentDate} 
        isDark={isDark} 
      />

      {/* 2. Quick Actions */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
          HOW CAN WE HELP TODAY?
        </Typography>
        <QuickActionsMenu isDark={isDark} actions={actions} />
      </Box>

      {/* 3. Summary Cards */}
      <SummaryCards stats={state.stats} isDark={isDark} />

      {/* 4. Main Dashboard Grid */}
      <Grid container spacing={4} sx={{ mt: 2, ml: 0, width: '100%' }}>
        
        {/* Left Column (Primary Focus) */}
        <Grid xs={12} lg={8}>
          <Stack spacing={4}>
            {/* Live Queue Box (Most Important) */}
            <Box>
              <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
                CURRENT QUEUE STATUS
              </Typography>
              <QueueStatusPanel queue={state.queue} isDark={isDark} />
            </Box>

            {/* Upcoming Appointment */}
            <Box>
              <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
                UPCOMING APPOINTMENTS
              </Typography>
              <UpcomingAppointmentCard appointment={state.nextAppointment} isDark={isDark} />
            </Box>
          </Stack>
        </Grid>

        {/* Right Column (Secondary / Context) */}
        <Grid xs={12} lg={4}>
          <Stack spacing={4} sx={{ height: '100%' }}>
            
            {/* Recent Messages */}
            <Box sx={{ flex: 1 }}>
              <MessagesPreviewCards messages={state.messages} isDark={isDark} />
            </Box>

            {/* Recent Activity */}
            <Box sx={{ flex: 1 }}>
              <RecentActivityList activities={state.activities} isDark={isDark} />
            </Box>
            
          </Stack>
        </Grid>

      </Grid>
    </Box>
  );
};

export default PatientDashboardDirector;
