import React from 'react';
import { Box, Grid, useTheme } from '@mui/material';

// Brain
import { useStaffDashboardState } from '../brain/useStaffDashboardState';

// UI
import { OperationalHeader } from '../UI/OperationalHeader';
import { MetricCards } from '../UI/MetricCards';
import { LiveQueuePanel } from '../UI/LiveQueuePanel';
import { AppointmentPanel } from '../UI/AppointmentPanel';
import { ActivityFeed } from '../UI/ActivityFeed';

export const StaffDashboardDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const {
    currentTime,
    stats,
    queue,
    appointments,
    activities,
    handleCallNext,
    handleApproveAppt,
    handleCancelAppt
  } = useStaffDashboardState();

  return (
    <Box sx={{ p: { xs: 2, lg: 4 }, width: '100%', height: '100vh', overflowY: 'auto', '&::-webkit-scrollbar': { display: 'none' } }}>
      {/* 1. Header */}
      <OperationalHeader currentTime={currentTime} isDark={isDark} />

      {/* 2. Top Metric Row */}
      <Box sx={{ mb: 4 }}>
        <MetricCards stats={stats} isDark={isDark} />
      </Box>

      {/* 3. Main Operational Grid */}
      <Grid container spacing={3}>
        {/* Left: Live Queue Operations */}
        <Grid xs={12} lg={4}>
          <LiveQueuePanel 
            queue={queue} 
            onCallNext={handleCallNext} 
            isDark={isDark} 
          />
        </Grid>

        {/* Center: Appointment Moderation */}
        <Grid xs={12} md={6} lg={4}>
           <AppointmentPanel 
            appointments={appointments} 
            onApprove={handleApproveAppt} 
            onCancel={handleCancelAppt} 
            isDark={isDark} 
           />
        </Grid>

        {/* Right: Activity & Comms */}
        <Grid xs={12} md={6} lg={4}>
           <ActivityFeed activities={activities} isDark={isDark} />
        </Grid>
      </Grid>

      {/* Ambient background glows specific to staff console */}
      <Box sx={{ 
        position: 'fixed', top: '20%', right: '10%', width: 500, height: 500, 
        background: 'radial-gradient(circle, rgba(16,185,129,0.03) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: -1, filter: 'blur(100px)' 
      }} />
      <Box sx={{ 
        position: 'fixed', bottom: '10%', left: '10%', width: 400, height: 400, 
        background: 'radial-gradient(circle, rgba(59,130,246,0.03) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: -1, filter: 'blur(100px)' 
      }} />
    </Box>
  );
};

export default StaffDashboardDirector;
