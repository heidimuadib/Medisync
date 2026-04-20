import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, IconButton, Stack, Grid, Button, CircularProgress, alpha } from '@mui/material';
import { X, UserCheck } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

interface Props {
  entry: DoctorQueueEntry | null;
  onClose: () => void;
  onStartServing: (id: string) => void;
  isActionLoading: boolean;
}

export const DoctorQueueModal: React.FC<Props> = ({ entry, onClose, onStartServing, isActionLoading }) => {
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

  return (
    <Dialog 
      open={!!entry} onClose={onClose} maxWidth="sm" fullWidth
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
          <Box sx={{ 
            width: 56, height: 56, borderRadius: 3, 
            bgcolor: alpha(getStatusColor(entry.status || ''), 0.1),
            color: getStatusColor(entry.status || ''),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: '1.2rem'
          }}>
            {entry.queue_number}
          </Box>
          <Box>
            <Typography component="span" variant="h5" sx={{ fontWeight: 900, color: '#fff', display: 'block' }}>{entry.patient_name}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {calculateAge(entry.patient?.dateOfBirth)}Y • {entry.patient?.gender}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 4 }}>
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
      </DialogContent>
      <DialogActions sx={{ p: 4, pt: 0, gap: 2 }}>
        <Button 
          fullWidth variant="contained" disabled={isActionLoading} onClick={() => { onStartServing(entry.id); onClose(); }}
          startIcon={isActionLoading ? <CircularProgress size={20} color="inherit" /> : <UserCheck size={20} />}
          sx={{ py: 2, borderRadius: 4, bgcolor: '#3b82f6', fontWeight: 800, '&:hover': { bgcolor: '#2563eb' } }}>
          Start Serving
        </Button>
        <Button 
          fullWidth variant="outlined" 
          sx={{ py: 2, borderRadius: 4, color: '#fff', borderColor: alpha('#fff', 0.2), fontWeight: 800, '&:hover': { bgcolor: alpha('#fff', 0.05), borderColor: alpha('#fff', 0.4) } }}>
          Open Profile
        </Button>
      </DialogActions>
    </Dialog>
  );
};
