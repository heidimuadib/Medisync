import React from 'react';
import { Box, Stack, Typography, Avatar, Chip, Button, Divider, Grid } from '@mui/material';
import { Play, CheckCircle, FileText, User, Calendar, MapPin, Activity, Clock } from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { getDoctorGlassStyle, getSubtle } from './glassStyles';

interface Props {
  appointment: DoctorAppointment | null;
  onStart: (id: string) => void;
  onEnd: (id: string) => void;
  isDark: boolean;
}

export const ConsultationPanel: React.FC<Props> = ({ appointment, onStart, onEnd, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  if (!appointment) return (
    <Box sx={{ ...glassStyle, p: 6, textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Typography variant="h6" color="text.secondary">Select an appointment to view details</Typography>
    </Box>
  );

  const ui = STATUS_UI_CONFIG[appointment.status] || { label: appointment.status, color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' };
  const patient = appointment.patientInfo;

  return (
    <Box sx={{ ...glassStyle, p: 4, height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', top: 0, right: 0, p: 4, opacity: 0.05, pointerEvents: 'none' }}>
        <Activity size={200} />
      </Box>

      <Stack spacing={4}>
        {/* Patient Hero */}
        <Stack direction="row" spacing={3} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
            <Avatar sx={{ width: 80, height: 80, bgcolor: subtle(0.05), border: `2px solid ${ui.color}40`, boxShadow: `0 8px 24px ${ui.color}20` }}>
              <User size={40} />
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -1 }}>{patient.name}</Typography>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 2.5, mt: 0.5 }}>
                <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>{patient.age}Y • {patient.gender} • {patient.bloodType}</Typography>
                <Chip size="small" label={ui.label} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 900, borderRadius: 2 }} />
              </Stack>
            </Box>
          </Stack>
          
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: ui.color }}>{appointment.time}</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>ESTIMATED START</Typography>
          </Box>
        </Stack>

        {/* Vital Info Grid */}
        <Grid container spacing={3}>
          <Grid xs={12} md={6}>
            <Box sx={{ p: 3, borderRadius: 5, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.04)}` }}>
              <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Activity size={14} /> REASON FOR VISIT
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, lineHeight: 1.6 }}>{appointment.reason}</Typography>
            </Box>
          </Grid>
          <Grid xs={12} md={6}>
             <Box sx={{ p: 3, borderRadius: 5, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.04)}` }}>
              <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Calendar size={14} /> PATIENT HISTORY
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Last Visit</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{patient.lastVisit}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Allergies</Typography>
                  <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 800 }}>{patient.allergies.join(', ')}</Typography>
                </Box>
              </Stack>
            </Box>
          </Grid>
        </Grid>

        {/* Consultation Actions */}
        <Box sx={{ mt: 'auto', pt: 4 }}>
          <Divider sx={{ mb: 4, borderStyle: 'dashed' }} />
          <Stack direction="row" spacing={3}>
            {appointment.status === 'READY' ? (
               <Button 
                fullWidth variant="contained" 
                startIcon={<Play size={20} />} 
                onClick={() => onStart(appointment.id)}
                sx={{ 
                  py: 2, borderRadius: 4, fontWeight: 900, bgcolor: 'primary.main',
                  boxShadow: '0 8px 32px rgba(59,130,246,0.3)',
                  transition: 'all 0.3s ease', '&:hover': { bgcolor: 'primary.dark', transform: 'translateY(-2px)' }
                }}
               >
                 START CLINICAL SESSION
               </Button>
            ) : appointment.status === 'IN_PROGRESS' ? (
              <Button 
                fullWidth variant="contained" 
                startIcon={<CheckCircle size={20} />} 
                onClick={() => onEnd(appointment.id)}
                sx={{ 
                  py: 2, borderRadius: 4, fontWeight: 900, bgcolor: '#10b981',
                  boxShadow: '0 8px 32px rgba(16,185,129,0.3)',
                  '&:hover': { bgcolor: '#059669' }
                }}
               >
                 COMPLETE CONSULTATION
               </Button>
            ) : (
              <Button 
                fullWidth variant="outlined" 
                disabled 
                sx={{ py: 2, borderRadius: 4, fontWeight: 900 }}
              >
                CONSULTATION {appointment.status}
              </Button>
            )}
            
            <Button 
              variant="outlined" 
              startIcon={<FileText size={20} />}
              sx={{ py: 2, px: 4, borderRadius: 4, fontWeight: 800, color: 'text.primary', borderColor: subtle(0.1) }}
            >
              Records
            </Button>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
