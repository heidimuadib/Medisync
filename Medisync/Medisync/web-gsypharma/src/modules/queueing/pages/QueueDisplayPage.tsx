import React, { useEffect, useState } from 'react';
import { Box, Grid } from '@mui/material';
import { QueueDisplayHeader } from '../components/QueueDisplayHeader';
import { NowServingPanel } from '../components/NowServingPanel';
import { NextQueuePanel } from '../components/NextQueuePanel';
import { UpcomingQueuePanel } from '../components/UpcomingQueuePanel';
// import { socketService } from '../../../services/socket.service'; // Adjust path if using global socket wrapper
// import { io } from 'socket.io-client';

interface QueueItem {
  id: string;
  queueNumber: string;
  patientName?: string;
  doctorName?: string;
  roomInfo?: string;
  status: 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE';
}

// Mock Data for Initial UI Development
const mockQueue: QueueItem[] = [
  { id: '1', queueNumber: 'A-102', status: 'SERVING', doctorName: 'Dr. Smith', roomInfo: 'Room 1' },
  { id: '2', queueNumber: 'B-205', status: 'CALLING', doctorName: 'Dr. Jones', roomInfo: 'Room 3' },
  { id: '3', queueNumber: 'A-103', status: 'ARRIVED', doctorName: 'Dr. Smith' },
  { id: '4', queueNumber: 'A-104', status: 'WAITING', doctorName: 'Dr. Smith' },
  { id: '5', queueNumber: 'B-206', status: 'WAITING', doctorName: 'Dr. Jones' },
  { id: '6', queueNumber: 'C-301', status: 'WAITING', doctorName: 'Dr. Lee' },
  { id: '7', queueNumber: 'A-105', status: 'WAITING', doctorName: 'Dr. Smith' },
];

export const QueueDisplayPage: React.FC = () => {
  const [queueList, setQueueList] = useState<QueueItem[]>(mockQueue);

  useEffect(() => {
    // ---- SOCKET.IO INTEGRATION PLACEHOLDER ----
    // const socket = io('https://your-api-url.com');
    // socket.on('queue:update', (updatedQueue: QueueItem[]) => {
    //   setQueueList(updatedQueue);
    // });
    // return () => { socket.disconnect(); };
    // ------------------------------------------
    
    // Simulate real-time updates for demonstration
    const interval = setInterval(() => {
      setQueueList([...mockQueue]); // Replace with actual API polling if socket fails
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  // Filter Logic based on requirements
  
  // Now Serving = status: SERVING or CALLING (Priority SERVING)
  const currentlyServing = queueList.find(q => q.status === 'SERVING') 
                        || queueList.find(q => q.status === 'CALLING') 
                        || null;

  // Next = next 1-3 WAITING/ARRIVED
  const nextItems = queueList
    .filter(q => q.status === 'WAITING' || q.status === 'ARRIVED')
    .slice(0, 3);

  // Upcoming = remaining WAITING
  const upcomingItems = queueList
    .filter(q => q.status === 'WAITING' || q.status === 'ARRIVED')
    .slice(3);

  return (
    <Box
      sx={{
        width: '100vw',
        height: '100vh',
        bgcolor: '#0a0f1c', // Deep dark clinic background
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden', // Prevent scrollbars
        fontFamily: '"Inter", "Roboto", sans-serif',
      }}>
      <QueueDisplayHeader />

      <Box sx={{ flex: 1, p: 4, height: 'calc(100vh - 100px)', overflow: 'hidden', display: 'flex', gap: 4, boxSizing: 'border-box' }}>
        
        {/* Main Now Serving Column (60% Width) */}
        <Box sx={{ width: '60%', height: '100%', flexShrink: 0 }}>
          <NowServingPanel currentlyServing={currentlyServing} />
        </Box>

        {/* Right Side Columns (40% Width) */}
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
