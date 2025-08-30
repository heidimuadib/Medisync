import { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Container, Typography, Box, Button, List, ListItem, ListItemText, Paper, Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// Simplified queue entry type for frontend
interface QueueEntry {
  id: string;
  patient_name: string;
  queue_number: number;
  status: string;
}

const fetchDoctorQueue = async (doctorId: string) => {
  const { data } = await api.get(`/queue/doctor/${doctorId}`);
  return data;
};

const DoctorQueuePage = () => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const doctorId = user?.id || '';

  const { data: queue, isLoading, error, refetch } = useQuery<QueueEntry[]>({
    queryKey: ['doctorQueue', doctorId],
    queryFn: () => fetchDoctorQueue(doctorId),
    enabled: !!doctorId,
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  useEffect(() => {
    if (!socket) return;
    
    socket.connect();

    // Listen for queue updates
    socket.on('queue:updated', (updatedQueue: any) => {
      console.log('Queue updated:', updatedQueue);
      refetch(); // Refresh the queue data
    });

    return () => {
      socket.disconnect();
    };
  }, [socket, refetch]);

  const handleNextPatient = async () => {
    try {
      await api.post(`/queue/doctor/${doctorId}/next`);
      refetch(); // Refresh the queue after advancing
    } catch (err) {
      console.error('Failed to advance queue', err);
    }
  };

  const handleStartConsultation = async (queueEntryId: string) => {
    try {
      await api.post(`/queue/${queueEntryId}/start-consultation`);
      refetch();
    } catch (err) {
      console.error('Failed to start consultation', err);
    }
  };

  const handleFinishConsultation = async (queueEntryId: string) => {
    try {
      await api.post(`/queue/${queueEntryId}/finish-consultation`);
      refetch();
    } catch (err) {
      console.error('Failed to finish consultation', err);
    }
  };

  if (!user || user.role !== 'DOCTOR') {
    return (
      <Container>
        <Alert severity="error">Access denied. Only doctors can view this page.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Patient Queue
      </Typography>
      
      <Box sx={{ mb: 3 }}>
        <Button 
          variant="contained" 
          onClick={handleNextPatient} 
          disabled={!queue || queue.length === 0}
          sx={{ mr: 2 }}
        >
          Next Patient
        </Button>
        <Button 
          variant="outlined" 
          onClick={() => refetch()}
        >
          Refresh Queue
        </Button>
      </Box>

      <Paper elevation={3}>
        {isLoading && (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography>Loading queue...</Typography>
          </Box>
        )}
        
        {error && (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">Error fetching queue</Alert>
          </Box>
        )}
        
        {queue && queue.length === 0 && (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography color="text.secondary">No patients in queue</Typography>
          </Box>
        )}
        
        {queue && queue.length > 0 && (
          <List>
            {queue.map((entry) => (
              <ListItem 
                key={entry.id}
                sx={{
                  borderBottom: 1,
                  borderColor: 'divider',
                  '&:last-child': { borderBottom: 0 }
                }}
              >
                <ListItemText 
                  primary={`${entry.queue_number}. ${entry.patient_name}`} 
                  secondary={`Status: ${entry.status}`}
                />
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {entry.status === 'WAITING' && (
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => handleStartConsultation(entry.id)}
                    >
                      Start
                    </Button>
                  )}
                  {entry.status === 'IN_CONSULTATION' && (
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      onClick={() => handleFinishConsultation(entry.id)}
                    >
                      Finish
                    </Button>
                  )}
                </Box>
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Container>
  );
};

export default DoctorQueuePage;