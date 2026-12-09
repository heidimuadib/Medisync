import React from 'react';
import { Dialog, DialogContent, Box, Typography, Stack, Avatar, IconButton } from '@mui/material';
import { X, ArrowRight, Calendar, MapPin, Stethoscope } from 'lucide-react';
import { type Appointment, STATUS_CONFIG, formatAppointmentDate } from '../brain/appointment-core';
import { panelSx, subtle } from './panelStyles';

interface Props {
  selectedDayDetail: Appointment[] | null;
  onClose: () => void;
  isDark: boolean;
  onSelect?: (apt: Appointment) => void;
}

/**
 * Day detail dialog (spec §4.7): plain white, rows are real buttons,
 * status as plain text.
 */
export const DayDetailModal: React.FC<Props> = ({ selectedDayDetail, onClose, onSelect }) => {
  const subtleFn = (o: number) => subtle(o);

  if (!selectedDayDetail || selectedDayDetail.length === 0) return null;

  // Derive the date from the first appointment
  const dateStr = selectedDayDetail[0]?.date || '';
  const formattedDate = dateStr
    ? formatAppointmentDate(dateStr)
    : 'Selected Day';

  return (
    <Dialog
      open={Boolean(selectedDayDetail)}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            ...panelSx,
            maxHeight: '80vh'
          }
        }
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${subtleFn(0.05)}` }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Calendar size={20} color="#3b82f6" />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {formattedDate}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              {selectedDayDetail.length} {selectedDayDetail.length === 1 ? 'Appointment' : 'Appointments'}
            </Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }} aria-label="Close">
          <X size={20} />
        </IconButton>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 2, display: 'block' }}>
          Select an appointment ({selectedDayDetail.length})
        </Typography>

        <Stack spacing={2}>
          {selectedDayDetail.map((apt) => {
            const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
            return (
              <Box
                key={apt.id}
                component="button"
                type="button"
                onClick={() => {
                  if (onSelect) {
                    onSelect(apt);
                    onClose();
                  }
                }}
                sx={{
                  p: 2.5, borderRadius: '6px', bgcolor: '#ffffff',
                  border: `1px solid ${subtleFn(0.05)}`,
                  cursor: onSelect ? 'pointer' : 'default',
                  textAlign: 'left',
                  color: '#0f172a',
                  fontFamily: 'inherit',
                  width: '100%',
                  '&:hover': onSelect ? { bgcolor: '#f8fafc' } : {}
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Avatar
                      src={apt.doctorAvatar}
                      sx={{
                        width: 48, height: 48,
                        bgcolor: '#eff6ff', color: '#3b82f6',
                        fontWeight: 700, fontSize: '1rem',
                        border: '1px solid #e2e8f0'
                      }}
                    >
                      {apt.doctorName.replace('Dr. ', '').charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                        {apt.doctorName}
                      </Typography>
                      <Stack direction="row" spacing={1.5} sx={{ mt: 0.5 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Stethoscope size={12} /> {apt.specialization}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <MapPin size={12} /> {apt.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}
                        </Typography>
                      </Stack>
                      <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                        Status: <span style={{ color: sc.color, fontWeight: 700 }}>{sc.label}</span>
                      </Typography>
                    </Box>
                  </Stack>
                  {onSelect && <ArrowRight size={20} color="#94a3b8" />}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
