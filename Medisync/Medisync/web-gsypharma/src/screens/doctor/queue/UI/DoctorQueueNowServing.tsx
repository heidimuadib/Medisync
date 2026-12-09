import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Stack, Button, CircularProgress } from '@mui/material';
import { Clock, Square, Activity, ClipboardList, Play } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';
import type { QueueItem } from '../../../../modules/queueing/types/queue.types';
import { splitQueue } from '../../../../modules/queueing/splitQueue';
import { QueueTicketView } from '../../../../modules/queueing/QueueTicketView';

/**
 * Doctor queue Now Serving — the shared queue ticket (spec §5), fed by
 * the doctor's own queue. Numbers are shown exactly as the endpoint
 * returns them; the person under each number is the patient. The
 * consultation actions sit below the ticket, not inside it.
 */

interface Props {
  entries: DoctorQueueEntry[];
  fetchState: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  isActionLoading: boolean;
  onStartServing: (id: string) => void;
  onMarkDone: (id: string) => void;
  onViewVitals: (patientId: string) => void;
}

export const DoctorQueueNowServing: React.FC<Props> = ({
  entries,
  fetchState,
  onRetry,
  isActionLoading,
  onStartServing,
  onMarkDone,
  onViewVitals,
}) => {
  const navigate = useNavigate();

  const calculateAge = (dob: string | undefined) => {
    if (!dob) return 'N/A';
    try {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return 'N/A';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      return age;
    } catch {
      return 'N/A';
    }
  };

  const items: QueueItem[] = entries.map((e) => ({
    id: e.id,
    queueNumber: e.queue_number,
    patientName: e.patient_name,
    status: e.status,
  }));
  const { next: nextList } = splitQueue(items);
  const nextItem = nextList[0] ?? null;
  const nextEntry = nextItem
    ? entries.find((e) => e.id === nextItem.id) ?? null
    : null;
  const currentPatientEntry =
    entries.find((e) => e.status?.toUpperCase() === 'SERVING') ?? null;

  return (
    <Box>
      <QueueTicketView
        items={items}
        fetchState={fetchState}
        onRetry={onRetry}
        nameFor={(item) => item.patientName}
      />

      {fetchState === 'ready' && currentPatientEntry && (
        <Box
          sx={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            p: 3,
            mt: 2,
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
            Reason for visit
          </Typography>
          <Typography sx={{ fontWeight: 600, mb: 2 }}>
            {currentPatientEntry.reason_for_visit || 'No reason specified.'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            {calculateAge(currentPatientEntry.patient?.dateOfBirth)}Y •{' '}
            {currentPatientEntry.patient?.gender || 'N/A'}
            {currentPatientEntry.consultation_start_time &&
              ` • Since ${new Date(currentPatientEntry.consultation_start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              variant="contained"
              size="medium"
              disabled={isActionLoading}
              onClick={() => onMarkDone(currentPatientEntry.id)}
              startIcon={
                isActionLoading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Square size={16} />
                )
              }
              sx={{
                flex: 1.5,
                py: 1.5,
                borderRadius: '6px',
                bgcolor: '#ef4444',
                fontWeight: 800,
                '&:hover': { bgcolor: '#dc2626' },
              }}
            >
              End Consultation
            </Button>
            <Button
              variant="contained"
              size="medium"
              onClick={() => onViewVitals(currentPatientEntry.patient_id)}
              startIcon={<Activity size={16} />}
              sx={{
                flex: 1,
                py: 1.5,
                borderRadius: '6px',
                fontWeight: 800,
              }}
            >
              Vitals
            </Button>
            <Button
              variant="outlined"
              size="medium"
              startIcon={<ClipboardList size={16} />}
              onClick={() =>
                navigate(`/doctor/records?id=${currentPatientEntry.patient_id}`)
              }
              sx={{ flex: 1, py: 1.5, borderRadius: '6px', fontWeight: 800 }}
            >
              Records
            </Button>
          </Stack>
        </Box>
      )}

      {fetchState === 'ready' && !currentPatientEntry && nextEntry && (
        <Box sx={{ mt: 2 }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => onStartServing(nextEntry.id)}
            startIcon={<Play size={20} />}
            sx={{ py: 1.5, px: 4, borderRadius: '6px', fontWeight: 800 }}
          >
            Start {nextEntry.queue_number}
          </Button>
        </Box>
      )}

      {fetchState === 'ready' && !currentPatientEntry && !nextEntry && (
        <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Clock size={16} color="#475569" />
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Select a patient from the queue below to begin their consultation.
          </Typography>
        </Box>
      )}
    </Box>
  );
};
