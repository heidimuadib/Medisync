import React from 'react';
import { 
  Dialog, DialogContent, Box, Typography, Avatar, Grid, 
  Chip, Divider, Stack, Button, IconButton, CircularProgress 
} from '@mui/material';
import { X, UserCheck, Mic, SkipForward, Trash2, Phone, Mail, MapPin, Calendar, Heart, RotateCcw } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';
import { getStatusStyle } from '../brain/queueTypes';

const calculateAge = (dob: string | undefined): string => {
  if (!dob) return '—';
  try {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return String(age);
  } catch (e) {
    return '—';
  }
};

interface PatientDetailModalProps {
  open: boolean;
  onClose: () => void;
  entry: QueueEntry | null;
  onAction: (id: string, action: string) => void;
  actionLoadingId: string | null;
  subtle: (opacity: number) => string;
  isDark: boolean;
}

export const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  open, onClose, entry, onAction, actionLoadingId, subtle, isDark
}) => {
  if (!entry) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      sx={{
        '& .MuiDialog-paper': {
          borderRadius: 4,
          backdropFilter: 'blur(24px) saturate(180%)',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.85)',
          backgroundImage: 'none',
          boxShadow: isDark 
            ? '0 20px 60px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.05)' 
            : '0 20px 60px rgba(0,0,0,0.1), inset 0 0 0 1px rgba(255,255,255,0.4)',
          overflow: 'hidden',
          color: isDark ? '#f8fafc' : '#1e293b',
        }
      }}
    >
      <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 1 }}>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'rgba(0,0,0,0.05)' } }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
          <Avatar sx={{
            width: 64, height: 64,
            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
            fontWeight: 800, fontSize: '1.25rem',
            boxShadow: '0 4px 12px rgba(59,130,246,0.2)',
          }}>
            {entry.patient?.firstName[0]}{entry.patient?.lastName[0]}
          </Avatar>
          <Box sx={{ textAlign: 'left' }}>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 0 }}>
              {entry.patient?.firstName} {entry.patient?.lastName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 1, fontSize: '0.75rem' }}>
              QUEUE NUMBER #{entry.queueNumber}
            </Typography>
          </Box>
          <Box sx={{ ml: 'auto', textAlign: 'right' }}>
            <Chip 
              label={entry.status} 
              size="small" 
              sx={{
                fontWeight: 800, fontSize: '0.65rem',
                color: getStatusStyle(entry.status).color,
                bgcolor: getStatusStyle(entry.status).bg,
                border: `1px solid ${getStatusStyle(entry.status).color}30`,
              }} 
            />
            <Typography variant="body2" sx={{ fontWeight: 700, mt: 0.5, color: 'text.secondary', fontSize: '0.75rem' }}>
              {entry.doctor?.lastName ? `Dr. ${entry.doctor.lastName}` : 'General Clinic'}
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ mb: 2.5, opacity: 0.5 }} />

        <Grid container component="div" spacing={2} sx={{ mb: 2.5 }}>
          {/* Demographics row - horizontal */}
          <Grid component="div" size={{ xs: 4 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Calendar size={11} /> Birth Date
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem' }}>
              {entry.patient?.dateOfBirth ? new Date(entry.patient.dateOfBirth).toLocaleDateString() : '—'}
            </Typography>
          </Grid>
          <Grid component="div" size={{ xs: 2 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Age</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, mt: 0.5, fontSize: '0.8rem', color: 'primary.main' }}>
              {entry.patient?.dateOfBirth ? `${calculateAge(entry.patient.dateOfBirth)}y` : '—'}
            </Typography>
          </Grid>
          <Grid component="div" size={{ xs: 3 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Heart size={11} /> Gender
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem', textTransform: 'capitalize' }}>{entry.patient?.gender || '—'}</Typography>
          </Grid>
          <Grid component="div" size={{ xs: 3 }} /> {/* Filler */}

          <Grid component="div" size={{ xs: 4 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Phone size={11} /> Phone
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem' }}>{entry.patient?.phone || 'No phone'}</Typography>
          </Grid>
          <Grid component="div" size={{ xs: 8 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Mail size={11} /> Email Address
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem', wordBreak: 'break-all' }}>{entry.patient?.email || 'No email'}</Typography>
          </Grid>

          <Grid component="div" size={{ xs: 12 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <MapPin size={11} /> Home Address
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.5, fontSize: '0.8rem' }}>{entry.patient?.address || 'No address provided.'}</Typography>
          </Grid>

          <Grid component="div" size={{ xs: 12 }}>
            <Box sx={{
              p: 2, mt: 1,
              bgcolor: 'primary.main',
              color: 'white',
              borderRadius: 3,
              boxShadow: '0 4px 12px rgba(59,130,246,0.15)'
            }}>
              <Typography variant="caption" sx={{ opacity: 0.8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, fontSize: '0.6rem' }}>Reason for Visit</Typography>
              <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.5, fontSize: '0.85rem', lineHeight: 1.4 }}>
                {entry.reasonForVisit || 'General Consultation'}
              </Typography>
            </Box>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, opacity: 0.6 }} />

        <Stack spacing={2}>
          {entry.status === 'WAITING' && (
            <Button
              fullWidth variant="contained" color="info"
              onClick={() => { onAction(entry.id, 'mark-arrived'); }}
              disabled={actionLoadingId === entry.id}
              startIcon={actionLoadingId === entry.id ? <CircularProgress size={20} /> : <UserCheck size={20} />}
              sx={{ py: 1.75, borderRadius: 3, fontWeight: 800, fontSize: '0.9rem', boxShadow: '0 4px 12px rgba(2,132,199,0.2)' }}>
              {actionLoadingId === entry.id ? 'Processing...' : 'Mark as Arrived'}
            </Button>
          )}

          {entry.status === 'ARRIVED' && (
            <Button
              fullWidth variant="contained" color="secondary"
              onClick={() => { onAction(entry.id, 'call'); }}
              disabled={actionLoadingId === entry.id}
              startIcon={actionLoadingId === entry.id ? <CircularProgress size={20} /> : <Mic size={20} />}
              sx={{ py: 1.75, borderRadius: 3, fontWeight: 800, fontSize: '0.9rem', boxShadow: '0 4px 12px rgba(147,51,234,0.2)' }}>
              {actionLoadingId === entry.id ? 'Calling...' : 'Call Patient'}
            </Button>
          )}

          {!['DONE', 'SERVING', 'SKIPPED'].includes(entry.status) && (
            <Stack direction="row" spacing={2}>
              <Button
                fullWidth variant="outlined"
                onClick={() => { onAction(entry.id, 'skip'); }}
                disabled={actionLoadingId === entry.id}
                startIcon={actionLoadingId === entry.id ? <CircularProgress size={18} /> : <SkipForward size={18} />}
                sx={{ 
                  color: '#f59e0b', 
                  borderColor: 'rgba(245,158,11,0.3)',
                  py: 1.5, 
                  borderRadius: 3, 
                  fontWeight: 700,
                  '&:hover': { bgcolor: 'rgba(245,158,11,0.05)', borderColor: '#f59e0b' } 
                }}>
                {actionLoadingId === entry.id ? 'Skipping...' : 'Skip'}
              </Button>
              <Button
                fullWidth variant="outlined"
                onClick={() => { onAction(entry.id, 'mark-no-show'); }}
                disabled={actionLoadingId === entry.id}
                startIcon={actionLoadingId === entry.id ? <CircularProgress size={18} /> : <Trash2 size={18} />}
                sx={{ 
                  color: '#ef4444', 
                  borderColor: 'rgba(239,68,68,0.3)',
                  py: 1.5, 
                  borderRadius: 3, 
                  fontWeight: 700,
                  '&:hover': { bgcolor: 'rgba(239,68,68,0.05)', borderColor: '#ef4444' } 
                }}>
                {actionLoadingId === entry.id ? 'Removing...' : 'Remove'}
              </Button>
            </Stack>
          )}
          
          {entry.status === 'SKIPPED' && (
            <Stack direction="row" spacing={2}>
              <Button
                fullWidth variant="contained" color="secondary"
                onClick={() => { onAction(entry.id, 'rejoin'); }}
                disabled={actionLoadingId === entry.id}
                startIcon={actionLoadingId === entry.id ? <CircularProgress size={18} color="inherit" /> : <RotateCcw size={18} />}
                sx={{ py: 1.5, borderRadius: 3, fontWeight: 700 }}>
                {actionLoadingId === entry.id ? 'Rejoining...' : 'Rejoin Queue'}
              </Button>
              <Button
                fullWidth variant="outlined"
                onClick={() => { onAction(entry.id, 'mark-no-show'); }}
                disabled={actionLoadingId === entry.id}
                startIcon={actionLoadingId === entry.id ? <CircularProgress size={18} /> : <Trash2 size={18} />}
                sx={{ 
                  color: '#ef4444', 
                  borderColor: 'rgba(239,68,68,0.3)',
                  py: 1.5, 
                  borderRadius: 3, 
                  fontWeight: 700,
                  '&:hover': { bgcolor: 'rgba(239,68,68,0.05)', borderColor: '#ef4444' } 
                }}>
                {actionLoadingId === entry.id ? 'Removing...' : 'Remove'}
              </Button>
            </Stack>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
