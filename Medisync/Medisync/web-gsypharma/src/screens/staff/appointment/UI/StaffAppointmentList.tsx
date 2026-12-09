import React from 'react';
import { Box, Typography, Stack, Button } from '@mui/material';
import { Calendar, Stethoscope, FileText, CheckCircle, XCircle } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

/**
 * Appointment list — a plain list, not a card grid (spec §4.17). Same
 * content per row, same Approve / Decline actions in the same order for
 * pending appointments, same detail-on-click. Status is plain text.
 */

interface Props {
  appointments: Appointment[];
  loading: boolean;
  onUpdateStatus: (id: string, status: string) => void;
  onOpenDetail: (apt: Appointment) => void;
}

export const StaffAppointmentList: React.FC<Props> = ({
  appointments, onUpdateStatus, onOpenDetail
}) => {
  if (appointments.length === 0) {
    return (
      <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 8, textAlign: 'center' }}>
        <Calendar size={48} color="#94a3b8" style={{ marginBottom: 16 }} />
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary' }}>No Appointments Found</Typography>
        <Typography variant="body2" sx={{ color: 'text.disabled' }}>Adjust your month/year filters or search query.</Typography>
      </Box>
    );
  }

  return (
    <Box
      component="ul"
      aria-label="Appointments"
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
      }}
    >
      {appointments.map((apt) => {
        const sc = STATUS_CONFIG[apt.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
        const isPending = apt.status?.toUpperCase() === 'PENDING';

        return (
          <Box
            component="li"
            key={apt.id}
            onClick={() => onOpenDetail(apt)}
            sx={{
              p: 2.5,
              cursor: 'pointer',
              borderTop: '1px solid #e2e8f0',
              '&:first-of-type': { borderTop: 'none' },
              '&:hover': { bgcolor: '#f8fafc' },
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>
                  {apt.patient_first_name} {apt.patient_last_name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                  {apt.patient_phone || 'No phone'}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.85rem' }}>
                {sc.label}
              </Typography>
            </Stack>

            <Stack spacing={1}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Calendar size={13} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Stethoscope size={13} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Dr. {apt.doctor_last_name}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FileText size={13} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 400 }} noWrap>
                  {apt.reason_for_visit}
                </Typography>
              </Box>
            </Stack>

            {isPending && (
              <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #e2e8f0' }}>
                <Stack direction="row" spacing={1.5}>
                  <Button
                    fullWidth size="small" variant="contained"
                    onClick={(e) => { e.stopPropagation(); onUpdateStatus(apt.id, 'APPROVED'); }}
                    startIcon={<CheckCircle size={14} />}
                    sx={{ bgcolor: '#3b82f6', fontWeight: 800, fontSize: '0.75rem', borderRadius: '6px', '&:hover': { bgcolor: '#2563eb' } }}
                  >
                    Approve
                  </Button>
                  <Button
                    fullWidth size="small" variant="outlined"
                    onClick={(e) => { e.stopPropagation(); onUpdateStatus(apt.id, 'CANCELLED'); }}
                    startIcon={<XCircle size={14} />}
                    sx={{ borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444', fontWeight: 800, fontSize: '0.75rem', borderRadius: '6px', '&:hover': { bgcolor: 'rgba(239,68,68,0.05)' } }}
                  >
                    Decline
                  </Button>
                </Stack>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
};
