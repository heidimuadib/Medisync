import React from 'react';
import { Box, Grid } from '@mui/material';

// Brain
import { useStaffDashboardState } from '../brain/useStaffDashboardState';

// UI
import { OperationalHeader } from '../UI/OperationalHeader';
import { TodayList } from '../UI/TodayList';
import { LiveQueuePanel } from '../UI/LiveQueuePanel';
import { AppointmentPanel } from '../UI/AppointmentPanel';
import { ActivityFeed } from '../UI/ActivityFeed';

/**
 * Staff dashboard director (spec §4.15). Plain white panels on the
 * layout background; no radial gradients, no ambient glow boxes.
 */
export const StaffDashboardDirector: React.FC = () => {
  const {
    currentTime,
    stats,
    queue,
    appointments,
    activities,
    loading,
    error,
    fetchData,
    handleCallNext,
    handleApproveAppt,
    handleCancelAppt
  } = useStaffDashboardState();

  const fetchState = error ? 'error' : loading && queue.length === 0 ? 'loading' : 'ready';

  return (
    <Box sx={{
      p: { xs: 1.5, lg: 2 },
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
    }}>
      {/* 1. Header */}
      <OperationalHeader currentTime={currentTime} />

      {/* 2. Today figures */}
      <Box sx={{ mb: 3, mt: 0.5 }}>
        <TodayList stats={stats} />
      </Box>

      {/* 3. Main Operational Grid */}
      <Grid container spacing={3} sx={{ width: '100%', m: 0 }}>
        {/* Left: Live Queue Operations */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <LiveQueuePanel
            queue={queue}
            fetchState={fetchState}
            onCallNext={handleCallNext}
            onRetry={fetchData}
          />
        </Grid>

        {/* Center: Appointment Moderation */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <AppointmentPanel
            appointments={appointments}
            onApprove={handleApproveAppt}
            onCancel={handleCancelAppt}
          />
        </Grid>

        {/* Right: Activity & Comms */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <ActivityFeed activities={activities} />
        </Grid>
      </Grid>
    </Box>
  );
};

export default StaffDashboardDirector;
