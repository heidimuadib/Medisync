import React, { useEffect, useState, useCallback } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import api from '../../../api';
import socket from '../../../socket';

// Import Components
import { QueueDisplayHeader } from '../components/QueueDisplayHeader';
import { NowServingPanel } from '../components/NowServingPanel';
import { NextQueuePanel } from '../components/NextQueuePanel';
import { UpcomingQueuePanel } from '../components/UpcomingQueuePanel';

// Import Types
import { type QueueItem } from '../types/queue.types';
import { splitQueue } from '../splitQueue';

/**
 * Clinic wall display (spec §4.4, §5): white board, navy type, blue only
 * for the Now Serving number. Queue numbers are shown exactly as the
 * endpoint returns them — the old formatter that invented letter prefixes
 * from hardcoded doctor names and added 100 is deleted.
 *
 * States: loading ("Checking the live queue…"), live, empty
 * ("No one is waiting right now"), error (named cause + automatic retry
 * + manual "Try again"). An error is never shown as empty, never only a
 * toast, and no number is ever invented.
 *
 * The old number formatter is deleted: it invented letter prefixes from
 * hardcoded doctor names and added 100 to every number. The old voice
 * announcement block is deleted too: it used the browser speech API with
 * a hardcoded gender-filtered voice list and a sound flag that was a
 * constant true with no visible toggle, and the clinic has not confirmed
 * the feature is used. The board works without it; nothing is spoken.
 */
const AUTO_RETRY_MS = 15000;
const SOCKET_EVENTS = [
  'queue:status_update',
  'queue:updated',
  'queue:global_update',
  'queue:doctor_update',
  'queue:patient_updated',
] as const;

export const QueueDisplayPage: React.FC = () => {
  const [queueList, setQueueList] = useState<QueueItem[]>([]);
  const [fetchState, setFetchState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [servingIndex, setServingIndex] = useState(0);

  // The initial state is already 'loading', so the first fetch does not
  // set it again. The first fetch runs through promise callbacks (state
  // changes on an external event), and retries go through loadQueue below.
  const applyQueue = useCallback((data: unknown) => {
    setQueueList(Array.isArray(data) ? (data as QueueItem[]) : []);
    setFetchState('ready');
  }, []);

  const loadQueue = useCallback(async () => {
    try {
      const response = await api.get('/queue/public-clinic-queue');
      applyQueue(response.data);
    } catch {
      setFetchState('error');
    }
  }, [applyQueue]);

  const refetch = useCallback(() => {
    setFetchState('loading');
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    api.get('/queue/public-clinic-queue').then(
      (response) => applyQueue(response.data),
      () => setFetchState('error'),
    );
    if (!socket.connected) socket.connect();
    socket.emit('join', { room: 'staff:all' });

    const handleQueueUpdate = () => {
      loadQueue();
    };

    for (const event of SOCKET_EVENTS) socket.on(event, handleQueueUpdate);

    return () => {
      for (const event of SOCKET_EVENTS) socket.off(event, handleQueueUpdate);
    };
  }, [applyQueue, loadQueue]);

  // While the board shows an error it keeps retrying on its own, so the
  // "Trying again automatically" copy is true. A successful retry flips
  // the board back to live; the error screen stays up until then.
  useEffect(() => {
    if (fetchState !== 'error') return;
    const id = setInterval(() => {
      loadQueue();
    }, AUTO_RETRY_MS);
    return () => clearInterval(id);
  }, [fetchState, loadQueue]);

  const { serving: allServing, next: nextItems, upcoming: upcomingItems } = splitQueue(queueList);
  const hasActive = allServing.length > 0 || nextItems.length > 0 || upcomingItems.length > 0;

  // Cycle through serving patients if there are multiple. A stale index
  // is clamped at read time below, so no effect needs to reset it.
  useEffect(() => {
    if (allServing.length <= 1) return;

    const interval = setInterval(() => {
      setServingIndex((prev) => (prev + 1) % allServing.length);
    }, 5000); // Cycle every 5 seconds

    return () => clearInterval(interval);
  }, [allServing.length]);

  const currentlyServing = allServing.length > 0 ? allServing[servingIndex % allServing.length] : null;

  return (
    <Box
      sx={{
        width: '100vw',
        height: '100vh',
        bgcolor: '#ffffff',
        color: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        fontFamily: '"Inter", "Roboto", sans-serif',
      }}
    >
      <QueueDisplayHeader />

      {fetchState === 'loading' && (
        <Box
          role="status"
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            p: 4,
          }}
        >
          <CircularProgress size={32} />
          <Typography variant="h6" sx={{ color: '#0f172a' }}>
            Checking the live queue…
          </Typography>
        </Box>
      )}

      {fetchState === 'error' && (
        <Box
          role="alert"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            p: 4,
            textAlign: 'center',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
            Couldn&apos;t load the live queue — the clinic system is unreachable right now.
          </Typography>
          <Typography sx={{ color: '#475569' }}>
            Trying again automatically. Check the connection, then try again.
          </Typography>
          <Button variant="outlined" onClick={refetch} sx={{ mt: 2 }}>
            Try again
          </Button>
        </Box>
      )}

      {fetchState === 'ready' && !hasActive && (
        <Box
          role="status"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            p: 4,
            textAlign: 'center',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
            No one is waiting right now
          </Typography>
          <Typography sx={{ color: '#475569' }}>
            The queue is empty. Check again when patients arrive.
          </Typography>
          <Button variant="outlined" onClick={refetch} sx={{ mt: 2 }}>
            Check again
          </Button>
        </Box>
      )}

      {fetchState === 'ready' && hasActive && (
        <Box
          sx={{
            flex: 1,
            p: 4,
            height: 'calc(100vh - 100px)',
            overflow: 'hidden',
            display: 'flex',
            gap: 4,
            boxSizing: 'border-box',
          }}
        >
          <Box sx={{ width: '60%', height: '100%', flexShrink: 0 }}>
            <NowServingPanel currentlyServing={currentlyServing} />
          </Box>

          <Box
            sx={{
              width: 'calc(40% - 32px)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <NextQueuePanel nextItems={nextItems} />
            </Box>
            <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <UpcomingQueuePanel upcomingItems={upcomingItems} />
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};
