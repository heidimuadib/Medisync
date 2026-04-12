import React from 'react';
import { Dialog, DialogContent, Box, Stack, Typography, Button, Fade, IconButton } from '@mui/material';
import { AlertTriangle, X } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmColor?: 'primary' | 'error' | 'warning';
  isDark: boolean;
}

export const ModernConfirmModal: React.FC<Props> = ({ 
  open, onClose, onConfirm, title, message, 
  confirmLabel = 'Confirm', confirmColor = 'error', isDark 
}) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slots={{ transition: Fade }}
      slotProps={{
        paper: {
          sx: { 
            ...glassStyle, 
            borderRadius: 6, 
            backgroundImage: 'none',
            p: 0,
            overflow: 'hidden'
          }
        }
      }}>
      
      <DialogContent sx={{ p: 4 }}>
        <IconButton 
          onClick={onClose}
          sx={{ position: 'absolute', top: 12, right: 12, color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>

        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Box sx={{ 
            width: 72, height: 72, borderRadius: '50%', 
            bgcolor: confirmColor === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(234, 179, 8, 0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: confirmColor === 'error' ? 'error.main' : 'warning.main',
            mb: 1
          }}>
            <AlertTriangle size={36} />
          </Box>

          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900, mb: 1.5 }}>{title}</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600, lineHeight: 1.6 }}>
              {message}
            </Typography>
          </Box>

          <Stack direction="row" spacing={2} sx={{ width: '100%', pt: 2 }}>
            <Button 
              fullWidth variant="outlined" 
              onClick={onClose}
              sx={{ py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: subtle(0.1), color: 'text.primary' }}>
              Keep It
            </Button>
            <Button 
              fullWidth variant="contained" color={confirmColor}
              onClick={() => { onConfirm(); onClose(); }}
              sx={{ 
                py: 1.5, borderRadius: 3, fontWeight: 900, 
                boxShadow: confirmColor === 'error' ? '0 8px 24px rgba(239, 68, 68, 0.25)' : undefined 
              }}>
              {confirmLabel}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
