import React from 'react';
import { Container, Typography, Box, Paper, Divider, Chip } from '@mui/material';
import { useAuth } from '../../context/AuthContext';

export default function DoctorProfilePage() {
  const { user } = useAuth();

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Profile
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Manage your account settings and preferences
      </Typography>

      <Box mt={3}>
        <Paper elevation={1} sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Basic Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Box display="flex" alignItems="center" gap={2}>
            <Box>
              <Typography variant="subtitle2" color="text.secondary">
                Name
              </Typography>
              <Typography variant="body1">
                {user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '—'}
              </Typography>
            </Box>
          </Box>
          <Box mt={2}>
            <Typography variant="subtitle2" color="text.secondary">
              Email
            </Typography>
            <Typography variant="body1">{user?.email || '—'}</Typography>
          </Box>
          <Box mt={2}>
            <Typography variant="subtitle2" color="text.secondary">
              Role
            </Typography>
            <Chip label={user?.role || '—'} color="success" variant="outlined" size="small" />
          </Box>
        </Paper>
      </Box>

      <Box mt={3}>
        <Paper elevation={1} sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Preferences
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            Profile preferences coming soon.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
}


