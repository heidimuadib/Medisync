import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Stack, Typography, Avatar, Chip, Button, Divider, alpha } from '@mui/material';
import Grid from '@mui/material/Grid';
import { Play, CheckCircle, FileText, User, Calendar, Phone, Mail } from 'lucide-react';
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
  const navigate = useNavigate();

  if (!appointment) return (
    <Box sx={{ 
      ...glassStyle, 
      p: 6, 
      textAlign: 'center', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      gap: 3
    }}>
      <Box sx={{ p: 3, borderRadius: '50%', bgcolor: subtle(0.04), color: 'primary.main' }}>
        <User size={60} strokeWidth={1} />
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit, sans-serif' }}>Select a patient from the queue</Typography>
    </Box>
  );

  const ui = STATUS_UI_CONFIG[appointment.status] || { 
    label: appointment.status, 
    color: '#94a3b8', 
    bg: 'rgba(148,163,184,0.12)' 
  };
  const patient = appointment.patientInfo;

  return (
    <Box sx={{ 
      ...glassStyle, 
      p: 0, 
      height: '100%', 
      position: 'relative', 
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Staff Style Top Indicator Bar */}
      <Box sx={{ height: 6, width: '100%', bgcolor: ui.color }} />

      <Box sx={{ 
        p: 4, 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column',
        overflowY: 'auto',
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.12), borderRadius: 10 }
      }}>
        <Stack spacing={4}>
          
          {/* Patient Hero - Staff Style */}
          <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
            <Avatar sx={{ 
              width: 80, 
              height: 80, 
              bgcolor: alpha(ui.color, 0.1), 
              color: ui.color,
              fontWeight: 900, fontSize: '1.5rem',
              fontFamily: 'Outfit, sans-serif',
              border: `2px solid ${alpha(ui.color, 0.2)}`
            }}>
              {patient.name.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 950, fontFamily: 'Outfit, sans-serif', letterSpacing: -1, mb: 0.5 }}>
                {patient.name}
              </Typography>
              <Chip 
                label={ui.label} 
                size="small"
                sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 900, fontSize: '0.65rem', letterSpacing: 1 }}
              />
            </Box>
          </Stack>

          {/* Core Info Grid - Staff Style */}
          <Grid container spacing={4}>
            <Grid xs={12} sm={6}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 1, letterSpacing: 1 }}>DATE & TIME</Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Calendar size={18} color="#8b5cf6" />
                    <Typography variant="body1" sx={{ fontWeight: 800 }}>{appointment.time} • Today</Typography>
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 1, letterSpacing: 1 }}>PATIENT OVERVIEW</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 800, color: 'primary.main' }}>
                    {patient.age}Y • {patient.gender} • {patient.bloodType}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid xs={12} sm={6}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 1, letterSpacing: 1 }}>CONTACT INFO</Typography>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Phone size={16} color={subtle(0.4)} />
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{patient.phone || 'N/A'}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Mail size={16} color={subtle(0.4)} />
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{patient.email || 'N/A'}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Stack>
            </Grid>
          </Grid>

          {/* Clinical Reason - Staff Style Box */}
          <Box sx={{ p: 3, borderRadius: 5, bgcolor: subtle(0.04), border: `1px solid ${subtle(0.08)}` }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 950, display: 'block', mb: 1.5, letterSpacing: 1 }}>REASON FOR VISIT</Typography>
            <Stack direction="row" spacing={2}>
              <FileText size={20} color={ui.color} />
              <Typography variant="body1" sx={{ fontWeight: 700, lineHeight: 1.6 }}>
                {appointment.reason}
              </Typography>
            </Stack>
          </Box>

          {/* Patient History / Critical Allergies */}
          <Grid container spacing={3}>
            <Grid xs={12}>
               <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}` }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1 }}>LAST VISIT</Typography>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>{patient.lastVisit}</Typography>
              </Box>
            </Grid>
          </Grid>

          {/* Consultation Actions */}
          <Box sx={{ mt: 'auto', pt: 4 }}>
            <Divider sx={{ mb: 4, borderStyle: 'dashed' }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {appointment.status === 'READY' || appointment.status === 'APPROVED' ? (
                 <Button 
                  fullWidth variant="contained" 
                  startIcon={<Play size={20} fill="currentColor" />} 
                  onClick={() => onStart(appointment.id)}
                  sx={{ 
                    py: 2, borderRadius: 4, fontWeight: 900, bgcolor: 'primary.main',
                    fontFamily: 'Outfit, sans-serif',
                    boxShadow: '0 8px 32px rgba(59,130,246,0.3)',
                    '&:hover': { bgcolor: 'primary.dark', transform: 'translateY(-2px)' }
                  }}
                 >
                   START CLINICAL SESSION
                 </Button>
              ) : appointment.status === 'IN_PROGRESS' || appointment.status === 'SERVING' ? (
                <Button 
                  fullWidth variant="contained" 
                  startIcon={<CheckCircle size={20} fill="currentColor" />} 
                  onClick={() => onEnd(appointment.id)}
                  sx={{ 
                    py: 2, borderRadius: 4, fontWeight: 900, bgcolor: '#10b981',
                    fontFamily: 'Outfit, sans-serif',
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
                  sx={{ py: 2, borderRadius: 4, fontWeight: 900, fontFamily: 'Outfit, sans-serif' }}
                >
                  CONSULTATION {appointment.status}
                </Button>
              )}
              
              <Button 
                variant="outlined" 
                startIcon={<FileText size={20} />}
                onClick={() => navigate(`/doctor/records?id=${appointment.patientId}`)}
                sx={{ py: 2, px: { xs: 2, sm: 5 }, borderRadius: 4, fontWeight: 800, color: 'text.primary', borderColor: subtle(0.2), width: { xs: '100%', sm: 'auto' } }}
              >
                Records
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};
