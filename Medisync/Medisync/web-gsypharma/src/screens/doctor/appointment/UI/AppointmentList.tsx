import React from 'react';
import { Box, Typography, Avatar, Chip, alpha, Grid, Stack } from '@mui/material';
import { Clock, Calendar } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { getSubtle } from './glassStyles';

interface Props {
  appointments: DoctorAppointment[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isDark: boolean;
}

import { AppointmentCard } from './AppointmentCard';

export const AppointmentList: React.FC<Props> = ({ appointments, selectedId, onSelect, isDark }) => {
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
      {appointments.length === 0 ? (
        <Box sx={{ 
          p: 6, 
          textAlign: 'center', 
          borderRadius: 5, 
          bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', 
          border: `2px dashed ${subtle(0.1)}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2
        }}>
          <Calendar size={40} color={subtle(0.3)} />
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 800 }}>
            No appointments scheduled.
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={1.5}>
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
