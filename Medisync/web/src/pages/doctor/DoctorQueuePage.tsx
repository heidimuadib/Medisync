import { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Container, Typography, Box, TextField, Button, List, ListItem, ListItemText, Paper } from '@mui/material';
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
  const socket = useSocket();
  const { user } = useAuth(); // Assuming the user object has the doctor's ID
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const roomId = 'test-room'; // Example room

  // A real implementation would get the doctorId from the logged-in user context
  const doctorId = user?.id || 'some-default-doctor-id';

  const { data: queue, isLoading, error } = useQuery<QueueEntry[]>({
    queryKey: ['doctorQueue', doctorId],
    queryFn: () => fetchDoctorQueue(doctorId),
    enabled: !!doctorId, // Only run the query if doctorId is available
  });

  useEffect(() => {
    if (!socket) return;
    socket.connect();
    socket.emit('chat:join', { roomId });

    socket.on('chat:message', (message) => {
      setMessages((prevMessages) => [...prevMessages, message]);
    });

    // Listen for queue updates
    socket.on('queue:updated', (updatedQueue) => {
      // Logic to update the queue in the UI
      console.log('Queue updated:', updatedQueue);
    });

    return () => {
      socket.emit('chat:leave', { roomId });
      socket.disconnect();
    };
  }, [socket, roomId]);

  const handleSendMessage = () => {
    if (!socket) return;
    socket.emit('chat:message', { roomId, message: newMessage });
    setNewMessage('');
  };

  const handleNextPatient = async () => {
    try {
      await api.post(`/queue/doctor/${doctorId}/next`);
    } catch (err) {
      console.error('Failed to advance queue', err);
    }
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>Doctor Queue</Typography>
      <Button variant="contained" onClick={handleNextPatient} sx={{ mb: 2 }}>Next Patient</Button>
      <Paper elevation={3} sx={{ mb: 2 }}>
        {isLoading && <p>Loading queue...</p>}
        {error && <p>Error fetching queue</p>}
        <List>
          {queue?.map((entry) => (
            <ListItem key={entry.id}>
              <ListItemText 
                primary={`${entry.queue_number}. ${entry.patient_name}`} 
                secondary={`Status: ${entry.status}`}
              />
            </ListItem>
          ))}
        </List>
      </Paper>

      <Typography variant="h5" gutterBottom>Chat</Typography>
      <Box sx={{ height: '300px', border: '1px solid grey', mb: 2, overflowY: 'auto' }}>
        <List>
          {messages.map((msg, index) => (
            <ListItem key={index}>
              <ListItemText primary={msg.message} />
            </ListItem>
          ))}
        </List>
      </Box>
      <Box sx={{ display: 'flex' }}>
        <TextField
          fullWidth
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          label="Type a message"
        />
        <Button onClick={handleSendMessage} variant="contained">Send</Button>
      </Box>
    </Container>
  );
};

export default DoctorQueuePage;