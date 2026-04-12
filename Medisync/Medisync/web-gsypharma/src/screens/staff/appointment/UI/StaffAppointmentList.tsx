import React from 'react';
import { Box, Grid, Typography, Avatar, Chip, Stack, Button, Divider, alpha } from '@mui/material';
import { Calendar, Stethoscope, FileText, CheckCircle, XCircle, Clock } from 'lucide-react';
import type { Appointment } from '../brain/appointmentTypes';
import { STATUS_CONFIG } from './StaffAppointmentStyles';

interface Props {
  appointments: Appointment[];
  loading: boolean;
  onUpdateStatus: (id: string, status: string) => void;
  onOpenDetail: (apt: Appointment) => void;
  glassCard: any;
  subtle: (o: number) => string;
}

export const StaffAppointmentList: React.FC<Props> = ({ 
  appointments, loading, onUpdateStatus, onOpenDetail, glassCard, subtle 
}) => {
  if (appointments.length === 0) {
    return (
      <Box sx={{ ...glassCard, p: 8, textAlign: 'center' }}>
        <Calendar size={48} color={subtle(0.2)} style={{ marginBottom: 16 }} />
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary' }}>No Appointments Found</Typography>
        <Typography variant="body2" sx={{ color: 'text.disabled' }}>Adjust your month/year filters or search query.</Typography>
      </Box>
    );
  }

  return (
    <Grid container spacing={3}>
      {appointments.map((apt) => {
        const sc = STATUS_CONFIG[apt.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
        const isPending = apt.status?.toUpperCase() === 'PENDING';

        return (
          <Grid size={{ xs: 12, md: 6, lg: 4 }} key={apt.id}>
            <Box sx={{
              ...glassCard, p: 0, overflow: 'hidden', cursor: 'pointer',
              '&:hover': {
                transform: 'translateY(-4px)',
                borderColor: alpha('#3b82f6', 0.3),
                boxShadow: `0 12px 40px ${alpha('#000', 0.2)}`,
              },
            }} onClick={() => onOpenDetail(apt)}>
              <Box sx={{ height: 4, width: '100%', bgcolor: sc.color }} />
              
              <Box sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2.5 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Avatar sx={{
                      width: 44, height: 44, fontWeight: 900, fontSize: '0.9rem',
                      bgcolor: alpha(sc.color, 0.1), color: sc.color,
                      border: `1px solid ${alpha(sc.color, 0.2)}`
                    }}>
                      {apt.patient_first_name?.[0]}{apt.patient_last_name?.[0]}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#fff', fontSize: '0.95rem' }}>
                        {apt.patient_first_name} {apt.patient_last_name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                        {apt.patient_phone || 'No phone'}
                      </Typography>
                    </Box>
                  </Stack>
                  <Chip
                    label={sc.label}
                    size="small"
                    sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 900, fontSize: '0.65rem', letterSpacing: 1 }}
                  />
                </Stack>

                <Stack spacing={1.2}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Calendar size={13} color={subtle(0.4)} />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      {new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Stethoscope size={13} color={subtle(0.4)} />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      Dr. {apt.doctor_last_name}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <FileText size={13} color={subtle(0.4)} />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 400 }} noWrap>
                      {apt.reason_for_visit}
                    </Typography>
                  </Box>
                </Stack>

                {isPending && (
                  <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${subtle(0.05)}` }}>
                    <Stack direction="row" spacing={1.5}>
                      <Button
                        fullWidth size="small" variant="contained"
                        onClick={(e) => { e.stopPropagation(); onUpdateStatus(apt.id, 'APPROVED'); }}
                        startIcon={<CheckCircle size={14} />}
                        sx={{ bgcolor: '#10b981', fontWeight: 800, fontSize: '0.75rem', borderRadius: 2, '&:hover': { bgcolor: '#059669' } }}
                      >
                        Approve
                      </Button>
                      <Button
                        fullWidth size="small" variant="outlined"
                        onClick={(e) => { e.stopPropagation(); onUpdateStatus(apt.id, 'CANCELLED'); }}
                        startIcon={<XCircle size={14} />}
                        sx={{ borderColor: alpha('#ef4444', 0.3), color: '#ef4444', fontWeight: 800, fontSize: '0.75rem', borderRadius: 2, '&:hover': { bgcolor: alpha('#ef4444', 0.05) } }}
                      >
                        Decline
                      </Button>
                    </Stack>
                  </Box>
                )}
              </Box>
            </Box>
          </Grid>
        );
      })}
    </Grid>
  );
};
