import React from 'react';
import { Box, Typography, Alert } from '@mui/material';

interface PatientDetailCardProps {
  patient: any;
  title?: string;
  showSuccessMessage?: boolean;
}

export default function PatientDetailCard({ patient, title = 'Patient Details', showSuccessMessage = false }: PatientDetailCardProps) {
  if (!patient) return null;

  return (
    <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
      <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
        {title}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box>
          <Typography variant="caption" color="text.secondary">Name</Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {(patient.first_name || patient.firstName || '')} {(patient.last_name || patient.lastName || '')}
          </Typography>
        </Box>
        {(patient.phone_number || patient.phone) && (
          <Box>
            <Typography variant="caption" color="text.secondary">Phone</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {patient.phone_number || patient.phone}
            </Typography>
          </Box>
        )}
        {patient.email && (
          <Box>
            <Typography variant="caption" color="text.secondary">Email</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {patient.email}
            </Typography>
          </Box>
        )}
        {patient.gender && (
          <Box>
            <Typography variant="caption" color="text.secondary">Gender</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {patient.gender}
            </Typography>
          </Box>
        )}
        {patient.date_of_birth && (
          <Box>
            <Typography variant="caption" color="text.secondary">Date of Birth</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {new Date(patient.date_of_birth).toLocaleDateString()}
            </Typography>
          </Box>
        )}
        {patient.address && (
          <Box>
            <Typography variant="caption" color="text.secondary">Address</Typography>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {patient.address}
            </Typography>
          </Box>
        )}
        {showSuccessMessage && (
          <Alert severity="success" sx={{ mt: 1 }}>
            If this is the correct patient, you can proceed to the next step.
          </Alert>
        )}
      </Box>
    </Box>
  );
}

