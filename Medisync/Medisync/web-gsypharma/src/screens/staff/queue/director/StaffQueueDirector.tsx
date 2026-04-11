import React from 'react';
import { Box, Grid, CircularProgress, useTheme } from '@mui/material';
import { useStaffQueue } from '../brain/useStaffQueue';
import { StaffQueueHeader } from '../UI/StaffQueueHeader';
import { StaffQueueStats } from '../UI/StaffQueueStats';
import { StaffQueueTable } from '../UI/StaffQueueTable';
import { StaffQueueControlPanel } from '../UI/StaffQueueControlPanel';
import { getGlassCard, getGlassCardHover } from '../UI/StaffQueueStyles';
import { PatientInfoStepper } from '../../../shared_queueandappointment/PatientInfoStepper';
import { PatientDetailModal } from '../UI/PatientDetailModal';

export const StaffQueueDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassCard = getGlassCard(isDark);
  const glassCardHover = getGlassCardHover(isDark);
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  const brain = useStaffQueue();

  if (brain.loading && brain.queue.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  return (
    <Box className="animate-fade-in">
      <StaffQueueHeader 
        onRefresh={brain.fetchQueue} 
        onAddWalkIn={brain.handleWalkInOpen} 
        subtle={subtle} 
      />

      <StaffQueueStats 
        stats={brain.stats} 
        onFilter={brain.setStatusFilter}
        activeFilter={brain.statusFilter}
        glassCard={glassCard} 
        glassCardHover={glassCardHover} 
        subtle={subtle} 
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <StaffQueueTable 
            queue={brain.queue}
            filteredQueue={brain.filteredQueue}
            search={brain.search}
            setSearch={brain.setSearch}
            statusFilter={brain.statusFilter}
            setStatusFilter={brain.setStatusFilter}
            selectedEntryId={brain.selectedEntryId}
            setSelectedEntryId={brain.setSelectedEntryId}
            handleAction={brain.handleAction}
            actionLoadingId={brain.actionLoadingId}
            glassCard={glassCard}
            subtle={subtle}
            isDark={isDark}
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <StaffQueueControlPanel 
            servingEntry={brain.servingEntry}
            nextEntries={brain.nextEntries}
            glassCard={glassCard}
            subtle={subtle}
            isDark={isDark}
          />
        </Grid>
      </Grid>

      <PatientDetailModal
        open={Boolean(brain.selectedEntry)}
        onClose={() => brain.setSelectedEntryId(null)}
        entry={brain.selectedEntry || null}
        onAction={brain.handleAction}
        actionLoadingId={brain.actionLoadingId}
        subtle={subtle}
        isDark={isDark}
      />

      <PatientInfoStepper
        mode="queue"
        open={brain.isWalkInModalOpen}
        onClose={brain.handleWalkInClose}
        onSuccess={brain.fetchQueue}
      />
    </Box>
  );
};
