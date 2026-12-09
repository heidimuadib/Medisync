import React from 'react';
import {
  Dialog, DialogContent, Box, Typography, Avatar, Grid,
  Divider, Stack, Button, IconButton, CircularProgress
} from '@mui/material';
import { X, UserCheck, Mic, SkipForward, Trash2, Phone, Mail, MapPin, Calendar, Heart, RotateCcw } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';

/**
 * Patient detail modal — a plain white dialog (spec §4.16). Same fields,
 * same actions in the same order, same handlers. The avatar is solid
 * blue, not a blue-to-purple gradient; status is plain text; labels are
 * sentence case.
 */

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
  } catch {
    return '—';
  }
};

interface PatientDetailModalProps {
  open: boolean;
  onClose: () => void;
  entry: QueueEntry | null;
  onAction: (id: string, action: string) => void;
  actionLoadingId: string | null;
}

const FieldLabel: React.FC<{ icon?: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
    {icon}{children}
  </Typography>
);

export const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  open, onClose, entry, onAction, actionLoadingId
}) => {
  if (!entry) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '6px',
            background: '#ffffff',
            backgroundImage: 'none',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
            overflow: 'hidden',
            color: '#0f172a',
          }
        }
      }}
    >
      <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 1 }}>
        <IconButton onClick={onClose} size="small" aria-label="Close" sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
          <Avatar sx={{
            width: 64, height: 64,
            bgcolor: '#3b82f6',
            fontWeight: 800, fontSize: '1.25rem',
          }}>
            {entry.patient?.firstName[0]}{entry.patient?.lastName[0]}
          </Avatar>
          <Box sx={{ textAlign: 'left' }}>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 0 }}>
              {entry.patient?.firstName} {entry.patient?.lastName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 700, fontSize: '0.75rem' }}>
              Queue number #{entry.queueNumber}
            </Typography>
          </Box>
          <Box sx={{ ml: 'auto', textAlign: 'right' }}>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'text.primary' }}>
              {entry.status}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, mt: 0.5, color: 'text.secondary', fontSize: '0.75rem' }}>
              {entry.doctor?.lastName ? `Dr. ${entry.doctor.lastName}` : 'General Clinic'}
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ mb: 2.5, opacity: 0.5 }} />

        <Grid container component="div" spacing={2} sx={{ mb: 2.5 }}>
          <Grid component="div" size={{ xs: 4 }}>
            <FieldLabel icon={<Calendar size={11} />}>Birth date</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem' }}>
              {entry.patient?.dateOfBirth ? new Date(entry.patient.dateOfBirth).toLocaleDateString() : '—'}
            </Typography>
          </Grid>
          <Grid component="div" size={{ xs: 2 }}>
            <FieldLabel>Age</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 700, mt: 0.5, fontSize: '0.8rem', color: 'primary.main' }}>
              {entry.patient?.dateOfBirth ? `${calculateAge(entry.patient.dateOfBirth)}y` : '—'}
            </Typography>
          </Grid>
          <Grid component="div" size={{ xs: 3 }}>
            <FieldLabel icon={<Heart size={11} />}>Gender</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem', textTransform: 'capitalize' }}>{entry.patient?.gender || '—'}</Typography>
          </Grid>
          <Grid component="div" size={{ xs: 3 }} />

          <Grid component="div" size={{ xs: 4 }}>
            <FieldLabel icon={<Phone size={11} />}>Phone</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem' }}>{entry.patient?.phone || 'No phone'}</Typography>
          </Grid>
          <Grid component="div" size={{ xs: 8 }}>
            <FieldLabel icon={<Mail size={11} />}>Email address</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5, fontSize: '0.8rem', wordBreak: 'break-all' }}>{entry.patient?.email || 'No email'}</Typography>
          </Grid>

          <Grid component="div" size={{ xs: 12 }}>
            <FieldLabel icon={<MapPin size={11} />}>Home address</FieldLabel>
            <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.5, fontSize: '0.8rem' }}>{entry.patient?.address || 'No address provided.'}</Typography>
          </Grid>

          <Grid component="div" size={{ xs: 12 }}>
            <Box sx={{
              p: 2, mt: 1,
              bgcolor: '#f8fafc',
              color: 'text.primary',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
            }}>
              <FieldLabel>Reason for visit</FieldLabel>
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
              fullWidth variant="contained" color="primary"
              onClick={() => { onAction(entry.id, 'mark-arrived'); }}
              disabled={actionLoadingId === entry.id}
              startIcon={actionLoadingId === entry.id ? <CircularProgress size={20} /> : <UserCheck size={20} />}
              sx={{ py: 1.75, borderRadius: '6px', fontWeight: 800, fontSize: '0.9rem' }}>
              {actionLoadingId === entry.id ? 'Processing...' : 'Mark as Arrived'}
            </Button>
          )}

          {entry.status === 'ARRIVED' && (
            <Button
              fullWidth variant="contained" color="primary"
              onClick={() => { onAction(entry.id, 'call'); }}
              disabled={actionLoadingId === entry.id}
              startIcon={actionLoadingId === entry.id ? <CircularProgress size={20} /> : <Mic size={20} />}
              sx={{ py: 1.75, borderRadius: '6px', fontWeight: 800, fontSize: '0.9rem' }}>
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
                  borderRadius: '6px',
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
                  borderRadius: '6px',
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
                fullWidth variant="contained" color="primary"
                onClick={() => { onAction(entry.id, 'rejoin'); }}
                disabled={actionLoadingId === entry.id}
                startIcon={actionLoadingId === entry.id ? <CircularProgress size={18} color="inherit" /> : <RotateCcw size={18} />}
                sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700 }}>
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
                  borderRadius: '6px',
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
