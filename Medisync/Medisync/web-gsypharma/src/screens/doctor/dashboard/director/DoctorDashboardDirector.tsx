import { Box, Grid, Typography, Stack, useTheme } from '@mui/material';
import { useNavigate } from 'react-router-dom';

// Brain
import { useDoctorDashboardState } from '../brain/useDoctorDashboardState';

// UI
import {
  DoctorHero,
  DoctorTodayList,
  NowServingPanel,
  TodaysAppointmentsPanel,
  PendingQueuePanel,
  ClinicalToolsMenu
} from '../UI/DashboardComponents';

export const DoctorDashboardDirector: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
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
    }}>
      {/* 1. Header / greeting — one plain line */}
      <DoctorHero
        doctor={state.doctor}
        greeting={state.greeting}
        currentDate={state.currentDate}
        isDark={isDark}
      />

      {/* 2. Today's figures — one plain list */}
      <DoctorTodayList stats={state.stats} />

      {/* 3. Main operational layout */}
      <Grid container spacing={4} sx={{ mt: 1 }}>

        {/* Left column (current consultation and shortcuts) */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={4}>

            {/* Now Serving — primary action area */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.secondary', mb: 2, display: 'block' }}>
                 Current consultation
               </Typography>
               <NowServingPanel
                 consultation={state.currentConsultation}
                 onEnd={state.handleEndConsultation}
                 onCallNext={state.handleCallNext}
                 isDark={isDark}
               />
            </Box>

            {/* Quick clinical tools */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.secondary', mb: 2, display: 'block' }}>
                 Clinical shortcuts
               </Typography>
               <ClinicalToolsMenu isDark={isDark} onNavigate={(path) => navigate(path)} />
            </Box>

          </Stack>
        </Grid>

        {/* Right column (queue and schedule) */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={4}>

            {/* Next in line */}
            <PendingQueuePanel
              queue={state.pendingQueue}
              onStart={state.handleStartConsultation}
              isDark={isDark}
            />

            {/* Today's appointments */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.secondary', mb: 2, display: 'block' }}>
                 Appointment schedule
               </Typography>
               <TodaysAppointmentsPanel
                 appointments={state.appointments}
                 isDark={isDark}
                 onViewAll={() => navigate('/doctor/appointments')}
               />
            </Box>

          </Stack>
        </Grid>

      </Grid>

    </Box>
  );
};

export default DoctorDashboardDirector;
