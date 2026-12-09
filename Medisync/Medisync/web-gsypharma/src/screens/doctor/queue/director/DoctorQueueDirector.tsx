import React, { useState } from 'react';
import { Box, Grid, CircularProgress, Snackbar, Alert, Typography, Button } from '@mui/material';
import { AlertTriangle } from 'lucide-react';
import { useDoctorQueue } from '../brain/useDoctorQueue';
import { DoctorQueueMetrics } from '../UI/DoctorQueueMetrics';
import { DoctorQueueList } from '../UI/DoctorQueueList';
import { DoctorQueueNowServing } from '../UI/DoctorQueueNowServing';
import { DoctorQueueModal } from '../UI/DoctorQueueModal';
import { DoctorVitalsModal } from '../UI/DoctorVitalsModal';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

/**
 * Doctor queue director — plain white. Loading and error are named
 * states with text, not a bare spinner; the error state
 * offers a retry that actually reloads the queue.
 */

export const DoctorQueueDirector: React.FC = () => {
  const {
    queue,
    loading,
    error,
    retry,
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

  const currentPatientEntry = queue.find(q => q.status?.toUpperCase() === 'SERVING') || null;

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
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: '#3b82f6' }} />
        <Typography>Checking the live queue…</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 6, textAlign: 'center', maxWidth: 480 }}>
          <Box sx={{
            width: 80, height: 80, borderRadius: '6px', mx: 'auto', mb: 3,
            border: '1px solid #e2e8f0', color: '#475569',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AlertTriangle size={40} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, mb: 2 }}>
            Access issue
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6, mb: 3 }}>
            {error}
          </Typography>
          <Button variant="outlined" onClick={retry} sx={{ borderRadius: '6px', fontWeight: 800 }}>
            Try again
          </Button>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', position: 'relative' }}>
      <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
        {/* Control center: figures, search, type filter */}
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

        {/* Now Serving ticket */}
        <Grid size={{ xs: 12, lg: 7.5 }}>
          <DoctorQueueNowServing
            entries={queue}
            fetchState="ready"
            onRetry={retry}
            isActionLoading={isActionLoading}
            onStartServing={onStartServing}
            onMarkDone={onMarkDone}
            onViewVitals={handleViewVitals}
          />
        </Grid>

        {/* Patient queue table */}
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
        <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity as any} variant="filled" sx={{ width: '100%', borderRadius: '6px', fontWeight: 600 }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
