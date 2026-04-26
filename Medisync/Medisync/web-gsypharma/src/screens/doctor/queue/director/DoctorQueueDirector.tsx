import React, { useState } from 'react';
import { Box, Grid, CircularProgress, Snackbar, Alert, Typography, alpha, styled } from '@mui/material';
import { AlertTriangle } from 'lucide-react';
import { useDoctorQueue } from '../brain/useDoctorQueue';
import { DoctorQueueMetrics } from '../UI/DoctorQueueMetrics';
import { DoctorQueueList } from '../UI/DoctorQueueList';
import { DoctorQueueNowServing } from '../UI/DoctorQueueNowServing';
import { DoctorQueueModal } from '../UI/DoctorQueueModal';
import { DoctorVitalsModal } from '../UI/DoctorVitalsModal';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

const GlassCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  padding: theme.spacing(6),
}));

export const DoctorQueueDirector: React.FC = () => {
  const {
    loading,
    error,
    currentPatientEntry,
    nextInLine,
    stats,
    isActionLoading,
    searchQuery, setSearchQuery,
    filterType, setFilterType,
    filterStatus, setFilterStatus,
    handleStartServing,
    handleMarkDone
  } = useDoctorQueue();

  const [selectedEntry, setSelectedEntry] = useState<DoctorQueueEntry | null>(null);
  const [vitalsPatientId, setVitalsPatientId] = useState<string | null>(null);
  const [vitalsPatientName, setVitalsPatientName] = useState<string>('');
  const [snackbar, setSnackbar] = useState<{ open: boolean, message: string, severity: 'success' | 'error' | 'info' }>({ open: false, message: '', severity: 'success' });

  const onStartServing = async (id: string) => {
    const success = await handleStartServing(id);
    if (!success) setSnackbar({ open: true, message: 'Could not start consultation.', severity: 'error' });
  };

  const onMarkDone = async (id: string) => {
    const success = await handleMarkDone(id);
    if (success) {
      setSnackbar({ open: true, message: 'Consultation marked as finished.', severity: 'success' });
    } else {
      setSnackbar({ open: true, message: 'Could not finish consultation.', severity: 'error' });
    }
  };

  const handleViewVitals = (patientId: string) => {
    const patientName = currentPatientEntry?.patient_name || selectedEntry?.patient_name || 'Patient';
    setVitalsPatientId(patientId);
    setVitalsPatientName(patientName);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#3b82f6' }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <GlassCard sx={{ textAlign: 'center', maxWidth: 480 }}>
          <Box sx={{ 
            width: 80, height: 80, borderRadius: '50%', mx: 'auto', mb: 3,
            bgcolor: alpha('#f59e0b', 0.1), color: '#f59e0b',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: `1px solid ${alpha('#f59e0b', 0.2)}`
          }}>
            <AlertTriangle size={40} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#fff', mb: 2 }}>
            Access Issue
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            {error}
          </Typography>
        </GlassCard>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', position: 'relative' }}>
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        {/* TOP ROW: Control Center and Now Serving */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DoctorQueueMetrics 
            stats={stats} 
            currentFilter={filterStatus}
            onFilterStatus={setFilterStatus}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filterType={filterType}
            setFilterType={setFilterType}
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 7.5 }}>
          <DoctorQueueNowServing 
            currentPatientEntry={currentPatientEntry}
            nextPatientEntry={nextInLine[0]}
            isActionLoading={isActionLoading}
            onStartServing={onStartServing}
            onMarkDone={onMarkDone}
            onViewVitals={handleViewVitals}
          />
        </Grid>

        {/* BOTTOM ROW: Extended Patient Queue (Horizontal Belt) */}
        <Grid size={{ xs: 12 }}>
          <DoctorQueueList 
            patients={nextInLine}
            onSelectPatient={setSelectedEntry}
            currentFilter={filterStatus}
          />
        </Grid>
      </Grid>

      <DoctorQueueModal 
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onStartServing={onStartServing}
        isActionLoading={isActionLoading}
        hasActivePatient={!!currentPatientEntry}
      />

      <DoctorVitalsModal 
        open={Boolean(vitalsPatientId)}
        onClose={() => setVitalsPatientId(null)}
        patientId={vitalsPatientId}
        patientName={vitalsPatientName}
      />

      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity as any} variant="filled" sx={{ width: '100%', borderRadius: 3, fontWeight: 600 }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
