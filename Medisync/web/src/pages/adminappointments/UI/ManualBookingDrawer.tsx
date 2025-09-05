import React from 'react';
import { Drawer, Box, TextField, MenuItem, Button, Typography } from '@mui/material';
import { AdminDoctorSummary } from '../logic/useAdminAppointments';

export default function ManualBookingDrawer({
  open,
  onClose,
  doctors,
  onSubmit
}: {
  open: boolean;
  onClose: () => void;
  doctors: AdminDoctorSummary[];
  onSubmit: (payload: { patientEmail: string; doctorId: string; date: string; time: string; reason?: string }) => void;
}) {
  const [patientEmail, setPatientEmail] = React.useState('');
  const [doctorId, setDoctorId] = React.useState('');
  const [date, setDate] = React.useState('');
  const [time, setTime] = React.useState('');
  const [reason, setReason] = React.useState('');

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 360, p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Manual Booking</Typography>
        <TextField label="Patient Email" value={patientEmail} onChange={(e) => setPatientEmail(e.target.value)} fullWidth />
        <TextField select label="Doctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} fullWidth>
          {doctors.map(d => (
            <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
          ))}
        </TextField>
        <TextField type="date" label="Date" InputLabelProps={{ shrink: true }} value={date} onChange={(e) => setDate(e.target.value)} fullWidth />
        <TextField type="time" label="Time" InputLabelProps={{ shrink: true }} value={time} onChange={(e) => setTime(e.target.value)} fullWidth />
        <TextField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} fullWidth />
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" onClick={() => onSubmit({ patientEmail, doctorId, date, time, reason })} disabled={!patientEmail || !doctorId || !date || !time}>Book</Button>
        </Box>
      </Box>
    </Drawer>
  );
}


