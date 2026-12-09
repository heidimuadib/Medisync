import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { type DashboardAppointment } from '../brain/useStaffDashboardState';

/**
 * Appointments needing attention — a plain list (spec §4.15). Status is
 * plain text, not a pill. Approve / Decline keep their handlers and order.
 * The old "View all" and "Schedule new" buttons had no handlers, so they
 * are gone, not restyled.
 */

interface Props {
  appointments: DashboardAppointment[];
  onApprove: (id: string) => void;
  onCancel: (id: string) => void;
}

export const AppointmentPanel: React.FC<Props> = ({ appointments, onApprove, onCancel }) => {
  return (
    <Box
      sx={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        p: 3,
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
        Appointments
      </Typography>
      {appointments.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', py: 1 }}>
          No appointments today.
        </Typography>
      ) : (
        <Box
          component="ul"
          aria-label="Appointments"
          sx={{ listStyle: 'none', m: 0, p: 0 }}
        >
          {appointments.map((appt) => (
            <Box
              component="li"
              key={appt.id}
              sx={{
                py: 2,
                borderTop: '1px solid #e2e8f0',
                '&:first-of-type': { borderTop: 'none' },
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {appt.patientName}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {appt.time} · {appt.doctor}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                {appt.status}
              </Typography>
              {appt.status === 'PENDING' && (
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => onApprove(appt.id)}
                    sx={{ borderRadius: '6px', fontWeight: 800 }}
                  >
                    Approve
                  </Button>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => onCancel(appt.id)}
                    sx={{ borderRadius: '6px', fontWeight: 800, color: 'text.secondary' }}
                  >
                    Decline
                  </Button>
                </Box>
              )}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};
