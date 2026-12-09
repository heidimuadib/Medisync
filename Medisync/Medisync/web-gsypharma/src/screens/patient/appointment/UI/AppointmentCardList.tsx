import React from 'react';
import { Box, Typography, Avatar } from '@mui/material';
import { Clock, MapPin, Video } from 'lucide-react';
import { type Appointment, STATUS_CONFIG, formatAppointmentDate } from '../brain/appointment-core';

interface Props {
  appointments: Appointment[];
  isDark: boolean;
  onSelect: (apt: Appointment) => void;
}

/**
 * Appointments as a plain list (spec §4.7): real dates from the response,
 * status as plain text (not a pill), no card grid, no hover lift.
 */
export const AppointmentCardList: React.FC<Props> = ({ appointments, onSelect }) => {
  if (appointments.length === 0) {
    return (
      <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3 }}>
        <Typography sx={{ color: 'text.secondary' }}>No appointments match this view.</Typography>
      </Box>
    );
  }

  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5, maxWidth: 1200 }}>
      {appointments.map((apt) => {
        const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
        return (
          <Box component="li" key={apt.id}>
            <Box
              component="button"
              type="button"
              onClick={() => onSelect(apt)}
              sx={{
                display: 'flex',
                width: '100%',
                alignItems: 'center',
                gap: 2,
                p: 2,
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                cursor: 'pointer',
                textAlign: 'left',
                color: '#0f172a',
                fontFamily: 'inherit',
                '&:hover': { background: '#f8fafc' },
              }}
            >
              <Avatar
                src={apt.doctorAvatar}
                sx={{ width: 44, height: 44, border: '1px solid #e2e8f0', bgcolor: '#eff6ff', color: '#3b82f6' }}>
                {apt.doctorName.replace('Dr. ', '').charAt(0)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>{apt.doctorName}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {apt.specialization} — {formatAppointmentDate(apt.date)}
                  {apt.time ? ` · ${apt.time}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                  {apt.type === 'VIRTUAL' ? <Video size={14} /> : <MapPin size={14} />}
                  {apt.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}
                  {' · '}
                  <Clock size={14} /> {sc.label}
                </Typography>
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};
