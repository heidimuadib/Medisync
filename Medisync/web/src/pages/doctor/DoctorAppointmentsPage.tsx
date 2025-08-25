import React, { useEffect, useState } from 'react';
import { Container, Typography, Paper, List, ListItem, ListItemText, ListItemSecondaryAction, IconButton, Chip, Stack, Alert } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CancelIcon from '@mui/icons-material/Cancel';
import api from '../../services/api';

const statusColor = (s: string) => ({
  SCHEDULED: 'primary',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'error'
} as any)[s] || 'default';

const DoctorAppointmentsPage = () => {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const { data } = await api.get('/doctor/appointments');
      setItems(data || []);
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load');
    }
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      setError(null);
      await api.patch(`/doctor/appointments/${id}/status`, { status });
      setItems(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to update');
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>Today's Appointments</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Paper>
        <List>
          {items.map(item => (
            <ListItem key={item.id} divider>
              <ListItemText
                primary={`${item.appointmentTime} — ${item.patientName}`}
                secondary={item.reason}
              />
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip label={item.status} color={statusColor(item.status)} />
                {item.status === 'SCHEDULED' && (
                  <>
                    <IconButton color="warning" onClick={() => updateStatus(item.id, 'IN_PROGRESS')}><PlayArrowIcon /></IconButton>
                    <IconButton color="error" onClick={() => updateStatus(item.id, 'CANCELLED')}><CancelIcon /></IconButton>
                  </>
                )}
                {item.status === 'IN_PROGRESS' && (
                  <IconButton color="success" onClick={() => updateStatus(item.id, 'COMPLETED')}><DoneAllIcon /></IconButton>
                )}
              </Stack>
            </ListItem>
          ))}
        </List>
      </Paper>
    </Container>
  );
};

export default DoctorAppointmentsPage;
