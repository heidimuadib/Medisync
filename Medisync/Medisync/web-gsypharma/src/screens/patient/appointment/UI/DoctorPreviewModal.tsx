import React from 'react';
import { Dialog, DialogContent, Box, Stack, Avatar, Typography, Button } from '@mui/material';
import { MapPin, X } from 'lucide-react';
import { type Doctor } from '../brain/appointment-core';
import { panelSx, subtle } from './panelStyles';

interface Props {
  doctor: Doctor | null;
  onClose: () => void;
  onSelect: (doctorId: string) => void;
  isDark: boolean;
}

/**
 * Doctor preview dialog (spec §4.7, §6): plain white, only what the API
 * returns. No invented wait time, no invented consultation mode, no
 * invented bio or location — those rows render only when the data exists.
 */
export const DoctorPreviewModal: React.FC<Props> = ({ doctor, onClose, onSelect }) => {
  const subtleFn = (o: number) => subtle(o);

  if (!doctor) return null;

  return (
    <Dialog
      open={Boolean(doctor)}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            ...panelSx,
            p: 0,
            position: 'relative'
          }
        }
      }}>
      <Box
        component="button"
        type="button"
        onClick={onClose}
        aria-label="Close"
        style={{
          position: 'absolute', top: 16, right: 16, cursor: 'pointer', zIndex: 10,
          color: '#475569', background: 'none', border: 'none', padding: 4
        }}>
        <X size={24} />
      </Box>

      <DialogContent sx={{ p: 4 }}>
        <Stack spacing={3}>
          <Box sx={{ textAlign: 'center' }}>
            <Avatar src={doctor.avatar} sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>{doctor.name}</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 400 }}>{doctor.specialization}</Typography>
          </Box>

          {doctor.bio && (
            <Box sx={{ p: 3, bgcolor: '#f8fafc', border: `1px solid ${subtleFn(0.06)}`, borderRadius: '6px' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>About specialist</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>{doctor.bio}</Typography>
            </Box>
          )}

          {doctor.location && (
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Box sx={{ p: 1, borderRadius: '6px', bgcolor: '#eff6ff', display: 'flex' }}><MapPin size={18} color="#3b82f6" /></Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>Location</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{doctor.location}</Typography>
              </Box>
            </Stack>
          )}

          <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 400, textAlign: 'center' }}>
            Select this doctor to continue booking.
          </Typography>

          <Button
            fullWidth
            variant="contained"
            onClick={() => {
              onSelect(doctor.id);
              onClose();
            }}
            sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700, textTransform: 'none', boxShadow: 'none' }}>
            Select &amp; Continue
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
