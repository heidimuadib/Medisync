import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, IconButton, Stack, Grid, Button, CircularProgress, alpha, Divider } from '@mui/material';
import { X, UserCheck, ArrowLeft, User, Calendar, Heart, Activity, Clock } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

interface Props {
  entry: DoctorQueueEntry | null;
  onClose: () => void;
  onStartServing: (id: string) => void;
  isActionLoading: boolean;
  hasActivePatient: boolean;
}

export const DoctorQueueModal: React.FC<Props> = ({ entry, onClose, onStartServing, isActionLoading, hasActivePatient }) => {
  const [showProfile, setShowProfile] = useState(false);

  // Reset profile view when modal closes
  const handleClose = () => {
    setShowProfile(false);
    onClose();
  };

  if (!entry) return null;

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#f59e0b';
      case 'ARRIVED': return '#3b82f6';
      case 'CALLING': return '#8b5cf6';
      default: return '#64748b';
    }
  };

  const age = calculateAge(entry.patient?.dateOfBirth);
  const gender = entry.patient?.gender || 'N/A';
  const statusColor = getStatusColor(entry.status || '');

  const InfoCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) => (
    <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha('#fff', 0.02), border: '1px solid rgba(255,255,255,0.05)' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 0.5 }}>
        <Box sx={{ color: '#3b82f6', display: 'flex' }}>{icon}</Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase', fontSize: '0.65rem' }}>
          {label}
        </Typography>
      </Stack>
      <Typography variant="body1" sx={{ fontWeight: 800, color: '#fff', pl: 4 }}>
        {value}
      </Typography>
    </Box>
  );

  return (
    <Dialog
      open={!!entry} onClose={handleClose} maxWidth="sm" fullWidth
      slotProps={{
        paper: {
          sx: {
            background: '#1e293b',
            backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05))',
            borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 24px 70px rgba(0,0,0,0.5)'
          }
        }
      }}>
      <DialogTitle sx={{ p: 4, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {showProfile && (
            <IconButton onClick={() => setShowProfile(false)} sx={{ color: 'text.secondary', mr: -0.5 }}>
              <ArrowLeft size={20} />
            </IconButton>
          )}
          <Box sx={{
            width: 56, height: 56, borderRadius: 3,
            bgcolor: alpha(statusColor, 0.1),
            color: statusColor,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: '1.2rem'
          }}>
            {showProfile ? entry.patient_name.charAt(0) : entry.queue_number}
          </Box>
          <Box>
            <Typography component="span" variant="h5" sx={{ fontWeight: 900, color: '#fff', display: 'block' }}>
              {entry.patient_name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {showProfile ? 'Patient Profile' : `${age}Y • ${gender}`}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={handleClose} sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 4 }}>
        {showProfile ? (
          /* ─── Profile View ─── */
          <Stack spacing={3}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<User size={14} />} label="Age" value={`${age} years old`} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<User size={14} />} label="Gender" value={gender} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<Calendar size={14} />} label="Date of Birth" value={
                  entry.patient?.dateOfBirth
                    ? new Date(entry.patient.dateOfBirth).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
                    : 'N/A'
                } />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<Heart size={14} />} label="Relationship" value={entry.patient?.relationshipToUser || 'SELF'} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<Clock size={14} />} label="Check-in Time" value={
                  entry.check_in_time
                    ? new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'N/A'
                } />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <InfoCard icon={<Activity size={14} />} label="Queue Type" value={entry.queue_type?.toUpperCase() || 'N/A'} />
              </Grid>
            </Grid>

            {entry.vitals && (
              <>
                <Divider sx={{ borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.08)' }} />
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 2 }}>
                    VITALS
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 6 }}>
                      <InfoCard icon={<Activity size={14} />} label="Blood Pressure" value={entry.vitals.bp || 'N/A'} />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <InfoCard icon={<Heart size={14} />} label="Heart Rate" value={entry.vitals.hr ? `${entry.vitals.hr} bpm` : 'N/A'} />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <InfoCard icon={<Activity size={14} />} label="Temperature" value={entry.vitals.temp ? `${entry.vitals.temp}°C` : 'N/A'} />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <InfoCard icon={<Activity size={14} />} label="SpO2" value={entry.vitals.spo2 ? `${entry.vitals.spo2}%` : 'N/A'} />
                    </Grid>
                  </Grid>
                </Box>
              </>
            )}

            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1.5 }}>
                REASON FOR VISIT
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', bgcolor: alpha('#fff', 0.02), p: 3, borderRadius: 4, border: '1px solid rgba(255,255,255,0.05)' }}>
                {entry.reason_for_visit || "No reason specified."}
              </Typography>
            </Box>
          </Stack>
        ) : (
          /* ─── Default View ─── */
          <Stack spacing={4}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1.5 }}>
                EXPECTED VISIT DETAILS
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', bgcolor: alpha('#fff', 0.02), p: 3, borderRadius: 4, border: '1px solid rgba(255,255,255,0.05)' }}>
                {entry.reason_for_visit || "No reason specified."}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 2 }}>
                QUICK SUMMARY
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha('#fff', 0.02), border: '1px solid rgba(255,255,255,0.05)' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Relationship</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#fff' }}>{entry.patient?.relationshipToUser || 'N/A'}</Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha('#fff', 0.02), border: '1px solid rgba(255,255,255,0.05)' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Type</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#3b82f6' }}>{entry.queue_type?.toUpperCase()}</Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 4, pt: 0, gap: 2, flexDirection: 'column' }}>
        {hasActivePatient && (
          <Box sx={{ width: '100%', p: 2, borderRadius: 3, bgcolor: alpha('#f59e0b', 0.1), border: `1px solid ${alpha('#f59e0b', 0.2)}`, mb: 1 }}>
            <Typography variant="body2" sx={{ color: '#f59e0b', fontWeight: 800, textAlign: 'center' }}>
              ⚠️ You must end the current consultation before serving another patient.
            </Typography>
          </Box>
        )}
        <Stack direction="row" spacing={2} sx={{ width: '100%' }}>
          {!showProfile ? (
            <>
              <Button
                fullWidth variant="contained" 
                disabled={isActionLoading || hasActivePatient} 
                onClick={() => { onStartServing(entry.id); handleClose(); }}
                startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <UserCheck size={20} />}
                sx={{ py: 2, borderRadius: 4, bgcolor: hasActivePatient ? '#64748b' : '#3b82f6', fontWeight: 800, '&:hover': { bgcolor: hasActivePatient ? '#64748b' : '#2563eb' } }}>
                Start Serving
              </Button>
              <Button
                fullWidth variant="outlined"
                onClick={() => setShowProfile(true)}
                sx={{ py: 2, borderRadius: 4, color: '#fff', borderColor: alpha('#fff', 0.2), fontWeight: 800, '&:hover': { bgcolor: alpha('#fff', 0.05), borderColor: alpha('#fff', 0.4) } }}>
                Open Profile
              </Button>
            </>
          ) : (
            <Button
              fullWidth variant="contained" 
              disabled={isActionLoading || hasActivePatient} 
              onClick={() => { onStartServing(entry.id); handleClose(); }}
              startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <UserCheck size={20} />}
              sx={{ py: 2, borderRadius: 4, bgcolor: hasActivePatient ? '#64748b' : '#3b82f6', fontWeight: 800, '&:hover': { bgcolor: hasActivePatient ? '#64748b' : '#2563eb' } }}>
              Start Serving
            </Button>
          )}
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
