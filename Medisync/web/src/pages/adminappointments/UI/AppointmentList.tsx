import React from 'react';
import { Box, List, ListItem, ListItemText, Paper, Chip } from '@mui/material';
import { AdminAppointment } from '../logic/useAdminAppointments';

export default function AppointmentList({
  appointments
}: {
  appointments: AdminAppointment[];
}) {
  return (
    <Paper sx={{ p: 2, border: '1px solid #e2e8f0' }}>
      <List>
        {appointments.map(a => (
          <ListItem key={a.id} sx={{ borderBottom: '1px solid #e5e7eb' }}>
            <ListItemText
              primary={a.title || 'Appointment'}
              secondary={`${new Date(a.start_time).toLocaleString()} - ${new Date(a.end_time).toLocaleTimeString()}`}
            />
            <Chip size="small" label={a.status} />
          </ListItem>
        ))}
        {appointments.length === 0 && (
          <Box sx={{ color: '#64748b', fontSize: 14 }}>No appointments</Box>
        )}
      </List>
    </Paper>
  );
}


