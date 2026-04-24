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
    <Box sx={{ 
      p: { xs: 2, lg: 5 }, 
      width: '100%', 
      minHeight: '100vh',
      boxSizing: 'border-box',
      position: 'relative',
      background: isDark 
        ? 'radial-gradient(at 0% 0%, rgba(30,58,138,0.1) 0%, transparent 50%), radial-gradient(at 100% 0%, rgba(16,185,129,0.05) 0%, transparent 50%)'
        : 'radial-gradient(at 0% 0%, rgba(59,130,246,0.05) 0%, transparent 50%), radial-gradient(at 100% 0%, rgba(16,185,129,0.03) 0%, transparent 50%)'
    }}>
      {/* 1. Header */}
      <OperationalHeader currentTime={currentTime} isDark={isDark} />

      {/* 2. Top Metric Row */}
      <Box sx={{ mb: 6 }}>
        <MetricCards stats={stats} isDark={isDark} />
      </Box>

      {/* 3. Main Operational Grid */}
      <Grid container spacing={4}>
        {/* Left: Live Queue Operations */}
        <Grid item xs={12} lg={4}>
          <LiveQueuePanel 
            queue={queue} 
            onCallNext={handleCallNext} 
            isDark={isDark} 
          />
        </Grid>

        {/* Center: Appointment Moderation */}
        <Grid item xs={12} md={6} lg={4}>
           <AppointmentPanel 
            appointments={appointments} 
            onApprove={handleApproveAppt} 
            onCancel={handleCancelAppt} 
            isDark={isDark} 
           />
        </Grid>

        {/* Right: Activity & Comms */}
        <Grid item xs={12} md={6} lg={4}>
           <ActivityFeed activities={activities} isDark={isDark} />
        </Grid>
      </Grid>

      {/* Ambient background glows */}
      <Box sx={{ 
        position: 'fixed', top: '15%', right: '-5%', width: 600, height: 600, 
        background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: -1, filter: 'blur(80px)' 
      }} />
      <Box sx={{ 
        position: 'fixed', bottom: '-5%', left: '-5%', width: 500, height: 500, 
        background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: -1, filter: 'blur(80px)' 
      }} />
    </Box>
  );
};

export default StaffDashboardDirector;
