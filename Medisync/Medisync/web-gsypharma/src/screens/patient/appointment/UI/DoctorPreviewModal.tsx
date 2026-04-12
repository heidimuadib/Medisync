import React from 'react';
import { Dialog, DialogContent, Box, Stack, Avatar, Typography, Button, Divider, Fade } from '@mui/material';
import { MapPin, Clock, Video, X } from 'lucide-react';
import { type Doctor } from '../brain/appointment-core';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';

interface Props {
  doctor: Doctor | null;
  onClose: () => void;
  onSelect: (doctorId: string) => void;
  isDark: boolean;
}

export const DoctorPreviewModal: React.FC<Props> = ({ doctor, onClose, onSelect, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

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
            ...glassStyle, 
            borderRadius: 6, 
            backgroundImage: 'none',
            p: 0,
            position: 'relative'
          }
        }
      }}>
      <Box 
        onClick={onClose}
        sx={{ 
          position: 'absolute', top: 16, right: 16, cursor: 'pointer', zIndex: 10,
          color: 'text.secondary', '&:hover': { color: 'text.primary' }
        }}>
        <X size={24} />
      </Box>

      <DialogContent sx={{ p: 4 }}>
        <Fade in>
          <Stack spacing={4}>
            <Box sx={{ textAlign: 'center' }}>
              <Avatar src={doctor.avatar} sx={{ width: 120, height: 120, mx: 'auto', mb: 2, boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }} />
              <Typography variant="h5" sx={{ fontWeight: 900 }}>{doctor.name}</Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>{doctor.specialization}</Typography>
            </Box>

            <Box sx={{ ...glassStyle, p: 3, bgcolor: subtle(0.02) }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>About Specialist</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>{doctor.bio}</Typography>
            </Box>

            <Stack spacing={2.5}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Clinic Information</Typography>
              <Stack spacing={2}>
                {[
                  { icon: <MapPin size={18} color="#3b82f6" />, label: 'Location', value: doctor.location },
                  { icon: <Clock size={18} color="#10b981" />, label: 'Wait Time', value: 'Avg. 15-20 mins' },
                  { icon: <Video size={18} color="#8b5cf6" />, label: 'Consultation', value: 'Hybrid (Video/Clinic)' },
                ].map((item, idx) => (
                  <Stack key={idx} direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Box sx={{ p: 1, borderRadius: 2, bgcolor: subtle(0.04), display: 'flex' }}>{item.icon}</Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>{item.label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800 }}>{item.value}</Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Stack>

            <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: 'rgba(59,130,246,0.05)', border: '1px dashed rgba(59,130,246,0.3)' }}>
              <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 700, textAlign: 'center' }}>
                Ready to schedule? Click below to confirm selection and pick a time slot.
              </Typography>
            </Box>

            <Button 
              fullWidth 
              variant="contained" 
              onClick={() => {
                onSelect(doctor.id);
                onClose();
              }}
              sx={{ py: 1.5, borderRadius: 3, fontWeight: 900, boxShadow: '0 8px 32px rgba(59,130,246,0.3)' }}>
              Select & Continue
            </Button>
          </Stack>
        </Fade>
      </DialogContent>
    </Dialog>
  );
};
