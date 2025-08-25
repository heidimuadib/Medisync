import React, { useEffect, useState } from 'react';
import { Container, Typography, Box, Paper, TextField, Button, Grid, IconButton, List, ListItem, ListItemText, Divider, Alert } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import api from '../services/api';

const PatientAppointmentsPage = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [doctorUserId, setDoctorUserId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/patient/appointments');
      setAppointments(data || []);
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const book = async () => {
    try {
      setError(null);
      if (!doctorUserId || !appointmentDate || !appointmentTime) {
        setError('Doctor, date and time are required');
        return;
      }
      await api.post('/patient/appointments', { doctorUserId, appointmentDate, appointmentTime, reasonForVisit });
      setDoctorUserId(''); setAppointmentDate(''); setAppointmentTime(''); setReasonForVisit('');
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to book');
    }
  };

  const cancel = async (id: string) => {
    try {
      setError(null);
      await api.delete(`/patient/appointments/${id}`);
      setAppointments(prev => prev.filter(a => a.id !== id));
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to cancel');
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        My Appointments
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Upcoming
        </Typography>
        {loading ? (
          <Typography>Loading...</Typography>
        ) : (
          appointments.length === 0 ? (
            <Typography color="text.secondary">No upcoming appointments</Typography>
          ) : (
            <List>
              {appointments.map(a => (
                <React.Fragment key={a.id}>
                  <ListItem
                    secondaryAction={
                      <IconButton edge="end" aria-label="delete" onClick={() => cancel(a.id)}>
                        <DeleteIcon />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={`${a.appointmentTime} — ${a.doctorName}`}
                      secondary={`${a.appointmentReason || ''}`}
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          )
        )}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Book New Appointment
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth label="Doctor User ID" value={doctorUserId} onChange={(e) => setDoctorUserId(e.target.value)} />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField fullWidth label="Date" placeholder="YYYY-MM-DD" value={appointmentDate} onChange={(e) => setAppointmentDate(e.target.value)} />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField fullWidth label="Time" placeholder="HH:mm" value={appointmentTime} onChange={(e) => setAppointmentTime(e.target.value)} />
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth label="Reason" value={reasonForVisit} onChange={(e) => setReasonForVisit(e.target.value)} />
          </Grid>
          <Grid item xs={12}>
            <Button variant="contained" onClick={book}>Book Appointment</Button>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default PatientAppointmentsPage;
