import React from 'react';
import { Stack, Typography, Button } from '@mui/material';

interface Props {
  stats: any;
  isDark: boolean;
  selectedStatus: string | null;
  setSelectedStatus: (status: string | null) => void;
  viewMode: 'cards' | 'calendar';
}

/**
 * Appointment counts as one plain line (spec §4.7). The numbers come only
 * from the backend stats — nothing invented. Each count is still a filter
 * button, exactly as the stat cards were; in calendar view the filter is
 * off, as before.
 */
export const AppointmentStats: React.FC<Props> = ({ stats, selectedStatus, setSelectedStatus, viewMode }) => {
  const isCalendar = viewMode === 'calendar';

  const statsList = [
    { label: 'All', value: stats.total, key: null },
    { label: 'Pending', value: stats.pending, key: 'PENDING' },
    { label: 'Approved', value: stats.approved, key: 'APPROVED' },
    { label: 'Completed', value: stats.completed, key: 'COMPLETED' },
    { label: 'Cancelled', value: stats.cancelled, key: 'CANCELLED' },
  ];

  return (
    <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>
        {stats.total} {stats.total === 1 ? 'appointment' : 'appointments'}:
      </Typography>
      {statsList.map((s) => (
        <Button
          key={s.label}
          onClick={() => !isCalendar && setSelectedStatus(s.key)}
          disabled={isCalendar}
          aria-pressed={selectedStatus === s.key}
          sx={{
            fontWeight: selectedStatus === s.key ? 800 : 400,
            color: selectedStatus === s.key ? 'primary.main' : 'text.primary',
            textTransform: 'none',
            textDecoration: selectedStatus === s.key ? 'underline' : 'none',
            textUnderlineOffset: 4,
            p: 0.5,
            minWidth: 0,
            borderRadius: 1,
          }}
        >
          {s.label} ({s.value})
        </Button>
      ))}
    </Stack>
  );
};
