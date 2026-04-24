import React, { useEffect, useState, useCallback } from 'react';
import { Box } from '@mui/material';
import { QueueDisplayHeader } from '../components/QueueDisplayHeader';
import { NowServingPanel } from '../components/NowServingPanel';
import { NextQueuePanel } from '../components/NextQueuePanel';
import { UpcomingQueuePanel } from '../components/UpcomingQueuePanel';
import api from '../../../api';
import socket from '../../../socket';

interface QueueItem {
  id: string;
  queueNumber: string;
  patientName?: string;
  doctorName?: string;
  roomInfo?: string;
  status: 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE' | 'SKIPPED';
}

const formatQueueNumber = (num: number | string, doctorName: string = '') => {
  const prefix = doctorName.includes('Smith') ? 'A' :
    doctorName.includes('Jones') ? 'B' :
      doctorName.includes('Lee') ? 'C' : 'Q';
  const baseNum = typeof num === 'number' ? num + 100 : num;
  return `${prefix}-${baseNum}`;
};

export const QueueDisplayPage: React.FC = () => {
  const [queueList, setQueueList] = useState<QueueItem[]>([]);
  const [, setLoading] = useState(true);

  const fetchQueue = useCallback(async () => {
    try {
      const response = await api.get('/queue/public-clinic-queue');
      const formattedData = response.data.map((item: any) => ({
        ...item,
        queueNumber: formatQueueNumber(item.queueNumber, item.doctorName)
      }));
      setQueueList(formattedData);
    } catch (error) {
      console.error('Failed to fetch queue:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueue();

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit('join', { room: 'staff:all' });

    const handleQueueUpdate = () => {
      fetchQueue();
    };

    socket.on('queue:status_update', handleQueueUpdate);
    socket.on('queue:patient_joined', handleQueueUpdate);
    socket.on('queue:updated', handleQueueUpdate);
    socket.on('queue:patient_left', handleQueueUpdate);
    socket.on('queue:global_update', handleQueueUpdate);
    socket.on('queue:doctor_update', handleQueueUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueUpdate);
      socket.off('queue:patient_joined', handleQueueUpdate);
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('queue:patient_left', handleQueueUpdate);
      socket.off('queue:global_update', handleQueueUpdate);
      socket.off('queue:doctor_update', handleQueueUpdate);
    };
  }, [fetchQueue]);

  const currentlyServing = queueList.find(q => q.status === 'SERVING')
    || queueList.find(q => q.status === 'CALLING')
    || null;

  const nextItems = queueList
    .filter(q => q.id !== currentlyServing?.id && (q.status === 'WAITING' || q.status === 'ARRIVED' || q.status === 'CALLING' || q.status === 'SKIPPED'))
    .slice(0, 3);

  const upcomingItems = queueList
    .filter(q => q.id !== currentlyServing?.id && !nextItems.some(n => n.id === q.id) && (q.status === 'WAITING' || q.status === 'ARRIVED' || q.status === 'CALLING' || q.status === 'SKIPPED'));

  return (
    <Box
      sx={{
        width: '100vw',
        height: '100vh',
        bgcolor: '#0a0f1c',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: '"Inter", "Roboto", sans-serif',
      }}>
      <QueueDisplayHeader />

      <Box sx={{ flex: 1, p: 4, height: 'calc(100vh - 100px)', overflow: 'hidden', display: 'flex', gap: 4, boxSizing: 'border-box' }}>
        <Box sx={{ width: '60%', height: '100%', flexShrink: 0 }}>
          <NowServingPanel currentlyServing={currentlyServing} />
        </Box>

        <Box sx={{ width: 'calc(40% - 32px)', height: '100%', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <NextQueuePanel nextItems={nextItems} />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <UpcomingQueuePanel upcomingItems={upcomingItems} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
