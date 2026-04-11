import React from 'react';
import { Box, Typography, Grid, styled, alpha, useTheme, Chip, Stack, Button, LinearProgress, CircularProgress } from '@mui/material';
import { User, Clock, Heart, Activity, Thermometer, Droplets, Square, ClipboardList, Stethoscope, Play } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

const GlassCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  overflow: 'hidden',
  position: 'relative',
}));

const GlowBox = styled(Box)(({ color }: { color: string }) => ({
  position: 'absolute',
  width: '300px',
  height: '300px',
  background: `radial-gradient(circle, ${alpha(color, 0.15)} 0%, transparent 70%)`,
  filter: 'blur(60px)',
  pointerEvents: 'none',
  zIndex: 0,
}));

interface Props {
  currentPatientEntry: DoctorQueueEntry | null;
  nextPatientEntry?: DoctorQueueEntry | null;
  isActionLoading: boolean;
  onStartServing: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const DoctorQueueNowServing: React.FC<Props> = ({ 
  currentPatientEntry, nextPatientEntry, isActionLoading, onStartServing, onMarkDone 
}) => {
  const theme = useTheme();

  const calculateAge = (dob: any) => {
    if (!dob) return 'N/A';
    try {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return 'N/A';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      return age;
    } catch {
      return 'N/A';
    }
  };

  if (!currentPatientEntry) {
    return (
      <GlassCard sx={{ 
        p: 6, 
        minHeight: 400,
        display: 'flex', flexDirection: 'column', 
        justifyContent: 'center', alignItems: 'center', textAlign: 'center',
        border: `1px dashed ${alpha(theme.palette.divider, 0.2)}`,
        background: alpha(theme.palette.background.paper, 0.03),
      }}>
        <Box sx={{ 
          width: 90, height: 90, borderRadius: '50%', 
          bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          mb: 3, border: `1px solid ${alpha('#3b82f6', 0.2)}`
        }}>
          <Stethoscope size={44} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 900, color: '#fff', mb: 2, fontFamily: '"Outfit", sans-serif' }}>
          Consultation Ready
        </Typography>
        <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 320, mb: 5, display: 'block', lineHeight: 1.6 }}>
          Select a patient from the "Next in Line" queue to begin their clinical evaluation.
        </Typography>
        {nextPatientEntry && (
          <Button 
            variant="contained" size="large" onClick={() => onStartServing(nextPatientEntry.id)}
            startIcon={<Play size={22} />}
            sx={{ py: 2, px: 6, borderRadius: 3.5, bgcolor: '#10b981', fontWeight: 900, '&:hover': { bgcolor: '#059669' }, boxShadow: `0 10px 40px ${alpha('#10b981', 0.3)}` }}>
            Start {nextPatientEntry.queue_number}
          </Button>
        )}
      </GlassCard>
    );
  }

  return (
    <GlassCard sx={{ 
      p: 0, 
      display: 'flex', 
      flexDirection: 'column',
      border: `1px solid ${alpha('#ef4444', 0.2)}`, 
      boxShadow: `0 32px 64px ${alpha('#000', 0.4)}`,
      background: 'rgba(30, 41, 59, 0.4)',
    }}>
      <GlowBox color="#ef4444" sx={{ top: -150, right: -150, width: 250, height: 250 }} />
      <GlowBox color="#3b82f6" sx={{ bottom: -150, left: -150, width: 250, height: 250 }} />
      
      <Box sx={{ p: 3, position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Chip 
              label="NOW SERVING" 
              size="small"
              sx={{ bgcolor: alpha('#ef4444', 0.1), color: '#ef4444', fontWeight: 900, letterSpacing: 1.5, px: 1, mb: 1, fontSize: '0.65rem' }} 
            />
            <Typography variant="h3" sx={{ fontWeight: 900, fontFamily: '"Outfit", sans-serif', color: '#fff', fontSize: { xs: '2.5rem', md: '3.5rem' }, lineHeight: 1 }}>
              {currentPatientEntry.queue_number}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#fff' }}>Room 204</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>General Clinical Suite</Typography>
          </Box>
        </Box>

        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 0.5 }}>
                PATIENT DETAILS
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff', mb: 1, fontSize: '1.5rem' }}>
                {currentPatientEntry.patient_name}
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
                <Chip icon={<User size={12} />} size="small" label={`${calculateAge(currentPatientEntry.patient?.dateOfBirth)}Y • ${currentPatientEntry.patient?.gender || 'N/A'}`} sx={{ bgcolor: alpha(theme.palette.divider, 0.1), color: '#fff', fontSize: '0.75rem' }} />
                <Chip icon={<Clock size={12} />} size="small" label={`Since ${currentPatientEntry.consultation_start_time ? new Date(currentPatientEntry.consultation_start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '---'}`} sx={{ bgcolor: alpha(theme.palette.divider, 0.1), color: '#fff', fontSize: '0.75rem' }} />
              </Stack>
              
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 0.5 }}>
                REASON FOR VISIT
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.4, bgcolor: alpha(theme.palette.divider, 0.03), p: 2, borderRadius: 3, borderLeft: '3px solid #ef4444' }}>
                {currentPatientEntry.reason_for_visit}
              </Typography>
            </Box>
          </Grid>
          
          <Grid size={{ xs: 12, md: 5 }}>
            <Box sx={{ bgcolor: alpha(theme.palette.divider, 0.02), p: 2, borderRadius: 3, border: `1px solid ${alpha(theme.palette.divider, 0.05)}`, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1 }}>
                LATEST VITALS
              </Typography>
              {currentPatientEntry.vitals ? (
                <Stack spacing={1.5}>
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>BP</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: '#ef4444' }}>{currentPatientEntry.vitals.bp}</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={75} sx={{ height: 3, borderRadius: 1.5, bgcolor: alpha('#ef4444', 0.1), '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' } }} />
                  </Box>
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>HR</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: '#3b82f6' }}>{currentPatientEntry.vitals.hr}</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={60} sx={{ height: 3, borderRadius: 1.5, bgcolor: alpha('#3b82f6', 0.1), '& .MuiLinearProgress-bar': { bgcolor: '#3b82f6' } }} />
                  </Box>
                </Stack>
              ) : (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                    Waiting for vitals entry...
                  </Typography>
                </Box>
              )}
            </Box>
          </Grid>
        </Grid>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button 
            fullWidth variant="contained" size="medium" disabled={isActionLoading} onClick={() => onMarkDone(currentPatientEntry.id)}
            startIcon={isActionLoading ? <CircularProgress size={16} color="inherit" /> : <Square size={16} />}
            sx={{ py: 1.5, borderRadius: 3, bgcolor: '#ef4444', fontSize: '0.875rem', fontWeight: 800, '&:hover': { bgcolor: '#dc2626' } }}>
            End Consultation
          </Button>
          <Button 
            fullWidth variant="outlined" size="medium" startIcon={<ClipboardList size={16} />}
            sx={{ py: 1.5, borderRadius: 3, color: '#fff', borderColor: alpha('#fff', 0.2), fontSize: '0.875rem', fontWeight: 800 }}>
            Medical Record
          </Button>
        </Box>
      </Box>
    </GlassCard>
  );
};
