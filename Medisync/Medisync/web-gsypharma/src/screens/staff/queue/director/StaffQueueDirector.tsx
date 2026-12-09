import React from 'react';
import { Box, Grid, CircularProgress, Typography } from '@mui/material';
import { Lock } from 'lucide-react';
import { useStaffQueue } from '../brain/useStaffQueue';
import { StaffQueueHeader } from '../UI/StaffQueueHeader';
import { StaffQueueStats } from '../UI/StaffQueueStats';
import { StaffQueueTable } from '../UI/StaffQueueTable';
import { StaffQueueControlPanel } from '../UI/StaffQueueControlPanel';
import { PatientInfoStepper } from '../../../shared_queueandappointment/PatientInfoStepper';
import { PatientDetailModal } from '../UI/PatientDetailModal';

/**
 * Staff queue director (spec §4.16). Plain white panels; the error card
 * is plain with navy text (the old one had white text on a light glass
 * card, so it was invisible).
 */
export const StaffQueueDirector: React.FC = () => {
  const brain = useStaffQueue();

  if (brain.error) {
    return (
      <Box sx={{ p: 4 }}>
        <Box sx={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          p: 6,
          textAlign: 'center',
          maxWidth: 480,
          margin: '20vh auto',
        }}>
          <Box sx={{
            width: 80, height: 80, borderRadius: '50%', mx: 'auto', mb: 3,
            bgcolor: '#fef2f2', color: '#ef4444',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid #fee2e2'
          }}>
            <Lock size={40} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', mb: 2 }}>
            Access Restricted
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            {brain.error}
          </Typography>
        </Box>
      </Box>
    );
  }

  if (brain.loading && brain.queue.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <StaffQueueHeader
        onRefresh={brain.fetchQueue}
        onAddWalkIn={brain.handleWalkInOpen}
        isLoading={brain.loading}
      />

      <StaffQueueStats
        stats={brain.stats}
        onFilter={brain.setStatusFilter}
        activeFilter={brain.statusFilter}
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
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <StaffQueueControlPanel
            servingEntry={brain.servingEntry}
            nextEntries={brain.nextEntries}
          />
        </Grid>
      </Grid>

      <PatientDetailModal
        open={Boolean(brain.selectedEntry)}
        onClose={() => brain.setSelectedEntryId(null)}
        entry={brain.selectedEntry || null}
        onAction={brain.handleAction}
        actionLoadingId={brain.actionLoadingId}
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
