import React from 'react';
import { Box, Button } from '@mui/material';
import { QueueTicketView } from '../../../../modules/queueing/QueueTicketView';
import type { QueueItem } from '../../../../modules/queueing/types/queue.types';
import { type Patient } from '../brain/useStaffDashboardState';

/**
 * Staff live-queue panel — the shared queue ticket (spec §5), fed by the
 * staff's own queue. Numbers are shown exactly as the endpoint returns
 * them; the person under each number is the patient. "Call next" is the
 * one action, below the ticket. The old panel's END / skip / add buttons
 * had no handlers, so they are gone, not restyled.
 */

interface Props {
  queue: Patient[];
  fetchState: 'loading' | 'ready' | 'error';
  onCallNext: () => void;
  onRetry: () => void;
}

const ACTIVE_STATUSES = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'DONE', 'SKIPPED'];

export const LiveQueuePanel: React.FC<Props> = ({ queue, fetchState, onCallNext, onRetry }) => {
  const items: QueueItem[] = queue
    .filter((p) => p.status === 'COMPLETED' || ACTIVE_STATUSES.includes(p.status))
    .map((p) => ({
      id: p.id,
      queueNumber: String(p.ticketNumber),
      patientName: p.name,
      status: p.status === 'COMPLETED' ? 'DONE' : (p.status as QueueItem['status']),
    }));

  return (
    <Box
      sx={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <QueueTicketView
        items={items}
        fetchState={fetchState}
        onRetry={onRetry}
        nameFor={(item) => item.patientName}
      />

      <Button
        fullWidth
        variant="contained"
        onClick={onCallNext}
        disabled={fetchState !== 'ready'}
        sx={{ py: 1.5, borderRadius: '6px', fontWeight: 800 }}
      >
        Call next
      </Button>
    </Box>
  );
};
