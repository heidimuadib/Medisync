import React, { useState } from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, Alert } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { AdminUser } from '../logic/useAdminUser';

export default function DeleteUserDialog({ 
  open, 
  onClose, 
  onConfirm, 
  user 
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  user: AdminUser | null;
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningIcon color="error" />
        Delete User
      </DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This action cannot be undone. The user will be permanently removed from the system.
        </Alert>
        <Typography variant="body1" sx={{ mb: 2 }}>
          Are you sure you want to delete the following user?
        </Typography>
        <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 1 }}>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {user.first_name} {user.last_name}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            {user.email}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            Role: {user.role}
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button 
          onClick={handleConfirm} 
          color="error" 
          variant="contained"
          disabled={loading}
        >
          {loading ? 'Deleting...' : 'Delete User'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
