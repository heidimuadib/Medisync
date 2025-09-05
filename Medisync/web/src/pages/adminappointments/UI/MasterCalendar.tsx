import React from 'react';
import { Box, ToggleButton, ToggleButtonGroup, IconButton, Typography, Paper } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { CalendarView, AdminAppointment } from '../logic/useAdminAppointments';

export default function MasterCalendar({
  view,
  date,
  onChangeView,
  onPrev,
  onNext,
  appointments
}: {
  view: CalendarView;
  date: Date;
  onChangeView: (v: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  appointments: AdminAppointment[];
}) {
  return (
    <Paper sx={{ p: 2, border: '1px solid #e2e8f0' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={onPrev} size="small"><ChevronLeftIcon /></IconButton>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>{date.toDateString()}</Typography>
          <IconButton onClick={onNext} size="small"><ChevronRightIcon /></IconButton>
        </Box>
        <ToggleButtonGroup value={view} exclusive onChange={(_, v) => v && onChangeView(v)} size="small">
          <ToggleButton value="day">Day</ToggleButton>
          <ToggleButton value="week">Week</ToggleButton>
          <ToggleButton value="month">Month</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Placeholder grid - replace with real calendar later */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
        {Array.from({ length: view === 'day' ? 1 : view === 'week' ? 7 : 35 }).map((_, idx) => (
          <Box key={idx} sx={{ border: '1px solid #e5e7eb', borderRadius: 1, minHeight: 96, p: 1, backgroundColor: '#fff' }}>
            {/* lightweight placeholder: count appointments in this slot in future */}
            <Typography variant="caption" sx={{ color: '#64748b' }}>Slot {idx + 1}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}


