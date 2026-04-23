import React from 'react';
import { Box, Grid, CircularProgress, useTheme, Typography, alpha, styled } from '@mui/material';
import { AlertCircle, Lock } from 'lucide-react';
import { useStaffQueue } from '../brain/useStaffQueue';
import { StaffQueueHeader } from '../UI/StaffQueueHeader';
import { StaffQueueStats } from '../UI/StaffQueueStats';
import { StaffQueueTable } from '../UI/StaffQueueTable';
import { StaffQueueControlPanel } from '../UI/StaffQueueControlPanel';
import { getGlassCard, getGlassCardHover } from '../UI/StaffQueueStyles';
import { PatientInfoStepper } from '../../../shared_queueandappointment/PatientInfoStepper';
import { PatientDetailModal } from '../UI/PatientDetailModal';

const ErrorCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  padding: theme.spacing(6),
  textAlign: 'center',
  maxWidth: 480,
  margin: '20vh auto',
}));

export const StaffQueueDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassCard = getGlassCard(isDark);
  const glassCardHover = getGlassCardHover(isDark);
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  const brain = useStaffQueue();

  if (brain.error) {
    return (
      <Box sx={{ p: 4 }}>
        <ErrorCard>
          <Box sx={{ 
            width: 80, height: 80, borderRadius: '50%', mx: 'auto', mb: 3,
            bgcolor: alpha('#ef4444', 0.1), color: '#ef4444',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: `1px solid ${alpha('#ef4444', 0.2)}`
          }}>
            <Lock size={40} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#fff', mb: 2 }}>
            Access Restricted
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            {brain.error}
          </Typography>
        </ErrorCard>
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
    <Box className="animate-fade-in" sx={{ p: { xs: 2, md: 3 } }}>
      <StaffQueueHeader 
        onRefresh={brain.fetchQueue} 
        onAddWalkIn={brain.handleWalkInOpen} 
        subtle={subtle} 
        isLoading={brain.loading}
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
