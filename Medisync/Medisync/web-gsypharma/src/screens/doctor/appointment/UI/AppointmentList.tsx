import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import { Calendar } from 'lucide-react';
import { type DoctorAppointment } from '../brain/types';
import { getSubtle } from './glassStyles';

interface Props {
  appointments: DoctorAppointment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isDark: boolean;
  listTitle: string;
}

import { AppointmentCard } from './AppointmentCard';

export const AppointmentList: React.FC<Props> = ({ appointments, selectedId, onSelect, isDark, listTitle }) => {
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box
      sx={{
        flex: 1,
        overflowY: 'auto',
        pr: 1,
        pb: 4,
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.12), borderRadius: 10 }
      }}
    >
      <Typography variant="overline" sx={{ fontWeight: 950, color: 'text.secondary', letterSpacing: 2, mb: 2, display: 'block', px: 1 }}>
        {listTitle}
      </Typography>

      {appointments.length === 0 ? (
        <Box sx={{
          p: 6,
          textAlign: 'center',
          borderRadius: 4,
          bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
          border: `1px dashed ${subtle(0.15)}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
          mt: 1
        }}>
          <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: subtle(0.05), display: 'flex', alignItems: 'center', justifyContent: 'center', color: subtle(0.3) }}>
            <Calendar size={28} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ color: 'text.primary', fontWeight: 900 }}>
              No appointments scheduled.
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              All caught up for this schedule filter.
            </Typography>
          </Box>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {appointments.map((apt) => (
            <AppointmentCard
              key={apt.id}
              apt={apt}
              isSelected={selectedId === apt.id}
              onSelect={onSelect}
              isDark={isDark}
              subtle={subtle}
            />
          ))}
        </Grid>
      )}
    </Box>
  );
};
