import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem } from '@mui/material';
import { AdminDoctorSummary } from '../logic/useAdminAppointments';

export default function ReassignDialog({
  open,
  onClose,
  doctors,
  onConfirm
}: {
  open: boolean;
  onClose: () => void;
  doctors: AdminDoctorSummary[];
  onConfirm: (doctorId: string) => void;
}) {
  const [doctorId, setDoctorId] = React.useState('');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Reassign Appointment</DialogTitle>
      <DialogContent>
        <TextField select fullWidth label="Select Doctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} sx={{ mt: 1 }}>
          {doctors.map(d => (
            <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
          ))}
        </TextField>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={() => doctorId && onConfirm(doctorId)}>Confirm</Button>
      </DialogActions>
    </Dialog>
  );
}


