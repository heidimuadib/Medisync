import React from 'react';
import { Dialog, DialogContent, Box, Stack, Typography, Button, IconButton } from '@mui/material';
import { AlertTriangle, X } from 'lucide-react';
import { panelSx, subtle } from './panelStyles';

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

/**
 * Confirmation dialog (spec §4.7): plain white, same props and behaviour.
 */
export const ModernConfirmModal: React.FC<Props> = ({
  open, onClose, onConfirm, title, message,
  confirmLabel = 'Confirm', confirmColor = 'error'
}) => {
  const subtleFn = (o: number) => subtle(o);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            ...panelSx,
            p: 0,
            overflow: 'hidden'
          }
        }
      }}>

      <DialogContent sx={{ p: 4 }}>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{ position: 'absolute', top: 12, right: 12, color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>

        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Box sx={{
            width: 72, height: 72, borderRadius: '50%',
            bgcolor: confirmColor === 'error' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(234, 179, 8, 0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: confirmColor === 'error' ? 'error.main' : 'warning.main',
            mb: 1
          }}>
            <AlertTriangle size={36} />
          </Box>

          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.5 }}>{title}</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 400, lineHeight: 1.6 }}>
              {message}
            </Typography>
          </Box>

          <Stack direction="row" spacing={2} sx={{ width: '100%', pt: 2 }}>
            <Button
              fullWidth variant="outlined"
              onClick={onClose}
              sx={{ py: 1.5, borderRadius: '6px', fontWeight: 700, borderColor: subtleFn(0.1), color: 'text.primary', textTransform: 'none' }}>
              Keep It
            </Button>
            <Button
              fullWidth variant="contained" color={confirmColor}
              onClick={() => { onConfirm(); onClose(); }}
              sx={{
                py: 1.5, borderRadius: '6px', fontWeight: 700,
                textTransform: 'none',
                boxShadow: 'none'
              }}>
              {confirmLabel}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
