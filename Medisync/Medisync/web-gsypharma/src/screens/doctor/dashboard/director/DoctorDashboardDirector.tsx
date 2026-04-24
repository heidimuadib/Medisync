import React from 'react';
import { Box, Grid, Typography, Stack, useTheme } from '@mui/material';

// Brain
import { useDoctorDashboardState } from '../brain/useDoctorDashboardState';

// UI
import {
  DoctorHero,
  DoctorSummaryCards,
  NowServingPanel,
  TodaysAppointmentsPanel,
  PendingQueuePanel,
  ClinicalToolsMenu,
  DoctorRecentActivity
} from '../UI/DashboardComponents';

export const DoctorDashboardDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const state = useDoctorDashboardState();

  return (
    <Box sx={{ 
      p: { xs: 1.5, md: 2 }, 
      width: '100%',
      maxWidth: '100%',
      minHeight: '100vh', 
      display: 'block', 
      position: 'relative',
      overflowY: 'auto',
      overflowX: 'hidden',
      msOverflowStyle: 'none',
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': { display: 'none' }
    }}>
      {/* Ambient background glows for professional clinical aesthetic */}
      {isDark && (
        <>
          <Box sx={{ position: 'fixed', top: '-10%', left: '-10%', width: '60%', height: '60%', background: 'radial-gradient(circle, rgba(59,130,246,0.04) 0%, transparent 60%)', pointerEvents: 'none', zIndex: -1 }} />
          <Box sx={{ position: 'fixed', bottom: '-10%', right: '-10%', width: '50%', height: '50%', background: 'radial-gradient(circle, rgba(239,68,68,0.03) 0%, transparent 60%)', pointerEvents: 'none', zIndex: -1 }} />
        </>
      )}

      {/* 1. Header / Hero */}
      <DoctorHero 
        doctor={state.doctor} 
        greeting={state.greeting} 
        currentDate={state.currentDate} 
        isDark={isDark} 
      />

      {/* 2. Key Daily Metrics */}
      <DoctorSummaryCards stats={state.stats} isDark={isDark} />

      {/* 3. Main Operational Layout */}
      <Grid container spacing={4} sx={{ mt: 1 }}>
        
        {/* Left Column (Current Focus & Clinical Tools) */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={4}>
            
            {/* Now Serving Panel - Primary Action Area */}
            <Box>
               <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
                 CURRENT CONSULTATION
               </Typography>
               <NowServingPanel 
                 consultation={state.currentConsultation} 
                 onEnd={state.handleEndConsultation} 
                 onCallNext={state.handleCallNext}
                 isDark={isDark} 
               />
            </Box>

            {/* Quick Clinical Tools */}
            <Box>
               <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
                 CLINICAL SHORTCUTS
               </Typography>
               <ClinicalToolsMenu isDark={isDark} />
            </Box>

            {/* Today's Appointments */}
            <Box>
               <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>
                 APPOINTMENT SCHEDULE
               </Typography>
               <TodaysAppointmentsPanel appointments={state.appointments} isDark={isDark} />
            </Box>

          </Stack>
        </Grid>

        {/* Right Column (Upcoming & Context) */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={4} sx={{ height: '100%' }}>
            
            {/* Next in Line */}
            <Box sx={{ flex: 1 }}>
               <PendingQueuePanel 
                queue={state.pendingQueue} 
                onStart={state.handleStartConsultation}
                isDark={isDark} 
               />
            </Box>

            {/* Live Activity Stream */}
            <Box sx={{ flex: 1.5 }}>
              <DoctorRecentActivity activities={state.activity} isDark={isDark} />
            </Box>

          </Stack>
        </Grid>

      </Grid>

    </Box>
  );
};

export default DoctorDashboardDirector;
