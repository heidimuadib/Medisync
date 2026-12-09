import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Stack, Typography, Avatar, Button, Divider, Grid } from '@mui/material';
import { Play, CheckCircle, FileText, User, Calendar, Phone, Mail } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';

/**
 * Consultation panel (spec §4.12) — plain white, navy text. Keeps every
 * field: patient, date and time, age/gender/blood type, phone, email,
 * reason, and the start/complete/records actions. Status is plain text,
 * never a pill; no per-status colour tile.
 */

const surfaceSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
};

const subtle = (o: number) => `rgba(15, 23, 42, ${o})`;

interface Props {
  appointment: DoctorAppointment | null;
  onStart: (id: string) => void;
  onEnd: (id: string) => void;
  isDark: boolean;
}

export const ConsultationPanel: React.FC<Props> = ({ appointment, onStart, onEnd }) => {
  const navigate = useNavigate();

  if (!appointment) return (
    <Box sx={{
      ...surfaceSx,
      p: 8,
      textAlign: 'center',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    }}>
      <Box sx={{
        p: 4, borderRadius: '50%',
        border: '1px solid #e2e8f0',
        color: 'text.secondary',
        display: 'flex',
      }}>
        <User size={48} strokeWidth={1} style={{ opacity: 0.5 }} />
      </Box>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>
          No appointment selected
        </Typography>
        <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 700 }}>
          Select an appointment from the queue to start consultation
        </Typography>
      </Box>
    </Box>
  );

  const ui = STATUS_UI_CONFIG[appointment.status] || {
    label: appointment.status,
    color: '#475569',
    bg: 'rgba(71,85,105,0.12)'
  };
  const patient = appointment.patientInfo;

  return (
    <Box sx={{
      ...surfaceSx,
      p: 0,
      height: '100%',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <Box sx={{
        p: 2.5,
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.12), borderRadius: 10 }
      }}>
        <Stack spacing={3}>

          {/* Patient header */}
          <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
            <Avatar sx={{
              width: 60,
              height: 60,
              bgcolor: '#f8fafc',
              color: 'text.primary',
              fontWeight: 900, fontSize: '1.2rem',
              border: '1px solid #e2e8f0'
            }}>
              {patient.name.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 900, mb: 0 }}>
                {patient.name}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                Status: {ui.label}
              </Typography>
            </Box>
          </Stack>

          {/* Core info grid */}
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Date &amp; time</Typography>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Box sx={{ p: 1, borderRadius: '6px', border: '1px solid #e2e8f0', color: 'text.secondary', display: 'flex' }}>
                      <Calendar size={18} />
                    </Box>
                    <Typography variant="body1" sx={{ fontWeight: 800 }}>
                      {appointment.time} • {new Date(appointment.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Patient overview</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 900, color: 'primary.main' }}>
                    {patient.age}Y • {patient.gender} • {patient.bloodType}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Contact info</Typography>
                  <Stack spacing={2}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Box sx={{ p: 0.8, borderRadius: '6px', border: '1px solid #e2e8f0', color: 'text.secondary', display: 'flex' }}>
                        <Phone size={16} />
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 800 }}>{patient.phone || 'N/A'}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Box sx={{ p: 0.8, borderRadius: '6px', border: '1px solid #e2e8f0', color: 'text.secondary', display: 'flex' }}>
                        <Mail size={16} />
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 800 }}>{patient.email || 'N/A'}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Stack>
            </Grid>
          </Grid>

          {/* Clinical reason */}
          <Box sx={{
            p: 3.5,
            borderRadius: '6px',
            bgcolor: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 2 }}>Reason for visit</Typography>
            <Stack direction="row" spacing={2.5} sx={{ alignItems: 'flex-start' }}>
              <Box sx={{ p: 1, borderRadius: '6px', border: '1px solid #e2e8f0', color: 'text.secondary', display: 'flex' }}>
                <FileText size={20} />
              </Box>
              <Typography variant="body1" sx={{ fontWeight: 700, lineHeight: 1.7, color: 'text.primary' }}>
                {appointment.reason}
              </Typography>
            </Stack>
          </Box>

          {/* Consultation actions — only show for today's appointments */}
          {(() => {
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const isToday = appointment.date === todayStr;
            if (!isToday) return null;
            return (
              <Box sx={{ mt: 'auto', pt: 4 }}>
                <Divider sx={{ mb: 4, borderStyle: 'dashed' }} />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  {appointment.status === 'READY' || appointment.status === 'APPROVED' ? (
                     <Button
                      fullWidth variant="contained"
                      startIcon={<Play size={20} fill="currentColor" />}
                      onClick={() => onStart(appointment.id)}
                      sx={{
                        py: 2, borderRadius: '6px', fontWeight: 900, bgcolor: 'primary.main',
                        boxShadow: 'none',
                        '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' }
                      }}
                     >
                       Start Clinical Session
                     </Button>
                  ) : appointment.status === 'IN_PROGRESS' || appointment.status === 'SERVING' ? (
                    <Button
                      fullWidth variant="contained"
                      startIcon={<CheckCircle size={20} fill="currentColor" />}
                      onClick={() => onEnd(appointment.id)}
                      sx={{
                        py: 2, borderRadius: '6px', fontWeight: 900, bgcolor: '#10b981',
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#059669', boxShadow: 'none' }
                      }}
                     >
                       Complete Consultation
                     </Button>
                  ) : (
                    <Button
                      fullWidth variant="outlined"
                      disabled
                      sx={{ py: 2, borderRadius: '6px', fontWeight: 900 }}
                    >
                      Consultation {appointment.status}
                    </Button>
                  )}

                  <Button
                    variant="outlined"
                    startIcon={<FileText size={20} />}
                    onClick={() => navigate(`/doctor/records?id=${appointment.patientId}`)}
                    sx={{ py: 2, px: { xs: 2, sm: 5 }, borderRadius: '6px', fontWeight: 800, color: 'text.primary', borderColor: subtle(0.2), width: { xs: '100%', sm: 'auto' } }}
                  >
                    Records
                  </Button>
                </Stack>
              </Box>
            );
          })()}
        </Stack>
      </Box>
    </Box>
  );
};
