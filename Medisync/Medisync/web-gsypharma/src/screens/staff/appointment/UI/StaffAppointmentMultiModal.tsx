import React from 'react';
import {
  Dialog, DialogContent, Box, Typography, Avatar,
  Stack, IconButton
} from '@mui/material';
import { X, ChevronRight, Stethoscope } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { MONTH_NAMES } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

/**
 * Day list modal — a plain white dialog (spec §4.17) listing the
 * appointments on one calendar day. Each row is a real button, so it is
 * reachable and operable keyboard-only. Status is plain text.
 */

interface Props {
  open: boolean;
  onClose: () => void;
  appointments: Appointment[];
  day: number | null;
  month: number;
  year: number;
  onSelectAppointment: (apt: Appointment) => void;
}

export const StaffAppointmentMultiModal: React.FC<Props> = ({
  open, onClose, appointments, day, month, year, onSelectAppointment
}) => {
  if (!day) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '6px',
            background: '#ffffff',
            backgroundImage: 'none',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
            overflow: 'hidden'
          }
        }
      }}
    >
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {MONTH_NAMES[month]} {day}, {year}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {appointments.length} {appointments.length === 1 ? 'appointment' : 'appointments'}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="Close" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        <Stack spacing={0}>
          {appointments.map((apt) => {
            const sc = STATUS_CONFIG[apt.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
            return (
              <Box
                key={apt.id}
                component="button"
                type="button"
                onClick={() => { onSelectAppointment(apt); onClose(); }}
                sx={{
                  width: '100%', textAlign: 'left',
                  p: 2, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 2,
                  border: 'none', background: 'none',
                  borderBottom: '1px solid #e2e8f0',
                  '&:last-of-type': { borderBottom: 'none' },
                  '&:hover': { bgcolor: '#f8fafc' },
                }}
              >
                <Avatar sx={{ width: 40, height: 40, bgcolor: '#3b82f6', fontSize: '0.9rem', fontWeight: 700 }}>
                  {apt.patient_first_name[0]}{apt.patient_last_name[0]}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {apt.patient_first_name} {apt.patient_last_name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Stethoscope size={12} /> Dr. {apt.doctor_last_name} • {sc.label}
                  </Typography>
                </Box>
                <ChevronRight size={18} color="#94a3b8" />
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
