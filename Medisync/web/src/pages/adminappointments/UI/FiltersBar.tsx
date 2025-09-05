import React from 'react';
import { Box, TextField, MenuItem, Paper } from '@mui/material';
import { AdminDoctorSummary, CalendarView } from '../logic/useAdminAppointments';

export default function FiltersBar({
  doctors,
  selectedDoctorId,
  view,
  searchTerm,
  onChangeDoctor,
  onChangeView,
  onSearch
}: {
  doctors: AdminDoctorSummary[];
  selectedDoctorId: string | 'ALL';
  view: CalendarView;
  searchTerm: string;
  onChangeDoctor: (id: string | 'ALL') => void;
  onChangeView: (v: CalendarView) => void;
  onSearch: (term: string) => void;
}) {
  return (
    <Paper sx={{ p: 2, border: '1px solid #e2e8f0', display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      <TextField select size="small" label="Doctor" value={selectedDoctorId} onChange={(e) => onChangeDoctor(e.target.value as any)} sx={{ minWidth: 220 }}>
        <MenuItem value="ALL">All Doctors</MenuItem>
        {doctors.map(d => (
          <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="View" value={view} onChange={(e) => onChangeView(e.target.value as CalendarView)} sx={{ minWidth: 160 }}>
        <MenuItem value="day">Day</MenuItem>
        <MenuItem value="week">Week</MenuItem>
        <MenuItem value="month">Month</MenuItem>
      </TextField>
      <Box sx={{ flex: 1 }} />
      <TextField size="small" label="Search" value={searchTerm} onChange={(e) => onSearch(e.target.value)} sx={{ minWidth: 240 }} />
    </Paper>
  );
}


