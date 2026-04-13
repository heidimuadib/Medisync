import React from 'react';
import { Box, Typography, Chip, IconButton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { type ConsultationStatus } from '../brain/recordsTypes';

interface Props {
  patientName: string;
  referenceId: string;
  status: ConsultationStatus;
  isDark: boolean;
}

export const HeaderSection: React.FC<Props> = ({ patientName, referenceId, status, isDark }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'IN_PROGRESS': return 'primary';
      case 'COMPLETED': return 'success';
      case 'DRAFT': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      mb: 3
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
          <ArrowBackIcon />
        </IconButton>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'Outfit, sans-serif' }}>
            Clinical Record: {patientName}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            Session Ref: {referenceId}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Chip 
          label={status.replace('_', ' ')} 
          color={getStatusColor()}
          variant="filled"
          size="small"
          sx={{ fontWeight: 700, borderRadius: 1.5, px: 1 }}
        />
        <IconButton sx={{ color: 'text.secondary' }} aria-label="Print Record">
          <PrintOutlinedIcon />
        </IconButton>
      </Box>
    </Box>
  );
};
