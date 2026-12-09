import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, IconButton, Stack, Grid, Button, CircularProgress, Divider } from '@mui/material';
import { X, UserCheck, ArrowLeft, User, Calendar, Heart, Activity, Clock } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

/**
 * Doctor queue patient dialog — plain white, navy text, labelled
 * actions. Patient details and vitals are shown as plain labelled rows;
 * status is a word, not a colour.
 */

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

  const calculateAge = (dob: string | undefined) => {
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

  const age = calculateAge(entry.patient?.dateOfBirth);
  const gender = entry.patient?.gender || 'N/A';

  const InfoCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) => (
    <Box sx={{ p: 2, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 0.5 }}>
        <Box sx={{ color: '#3b82f6', display: 'flex' }}>{icon}</Box>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.65rem' }}>
          {label}
        </Typography>
      </Stack>
      <Typography variant="body1" sx={{ fontWeight: 800, pl: 4 }}>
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
            background: '#ffffff',
            backgroundImage: 'none',
            borderRadius: '6px',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
          }
        }
      }}>
      <DialogTitle sx={{ p: 4, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {showProfile && (
            <IconButton onClick={() => setShowProfile(false)} sx={{ color: 'text.secondary', mr: -0.5 }} aria-label="Back">
              <ArrowLeft size={20} />
            </IconButton>
          )}
          <Box sx={{
            width: 56, height: 56, borderRadius: '6px',
            border: '1px solid #e2e8f0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: '1.2rem'
          }}>
            {showProfile ? entry.patient_name.charAt(0) : entry.queue_number}
          </Box>
          <Box>
            <Typography component="span" variant="h5" sx={{ fontWeight: 900, display: 'block' }}>
              {entry.patient_name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {showProfile ? 'Patient Profile' : `${age}Y • ${gender} • ${entry.status}`}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={handleClose} sx={{ color: 'text.secondary' }} aria-label="Close">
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
                <Divider sx={{ borderStyle: 'dashed' }} />
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 2 }}>
                    Vitals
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
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1.5 }}>
                Reason for visit
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', p: 3, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                {entry.reason_for_visit || "No reason specified."}
              </Typography>
            </Box>
          </Stack>
        ) : (
          /* ─── Default View ─── */
          <Stack spacing={4}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1.5 }}>
                Expected visit details
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', p: 3, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                {entry.reason_for_visit || "No reason specified."}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 2 }}>
                Quick summary
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Relationship</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>{entry.patient?.relationshipToUser || 'N/A'}</Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Type</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>{entry.queue_type?.toUpperCase()}</Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 4, pt: 0, gap: 2, flexDirection: 'column' }}>
        {hasActivePatient && (
          <Box sx={{ width: '100%', p: 2, borderRadius: '6px', border: '1px solid #e2e8f0', borderLeft: '4px solid #f59e0b', mb: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 800, textAlign: 'center' }}>
              You must end the current consultation before serving another patient.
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
                sx={{ py: 2, borderRadius: '6px', fontWeight: 800 }}>
                Start Serving
              </Button>
              <Button
                fullWidth variant="outlined"
                onClick={() => setShowProfile(true)}
                sx={{ py: 2, borderRadius: '6px', fontWeight: 800 }}>
                Open Profile
              </Button>
            </>
          ) : (
            <Button
              fullWidth variant="contained"
              disabled={isActionLoading || hasActivePatient}
              onClick={() => { onStartServing(entry.id); handleClose(); }}
              startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <UserCheck size={20} />}
              sx={{ py: 2, borderRadius: '6px', fontWeight: 800 }}>
              Start Serving
            </Button>
          )}
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
