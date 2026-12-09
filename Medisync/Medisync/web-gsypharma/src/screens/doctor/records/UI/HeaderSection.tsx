import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { type ConsultationStatus } from '../brain/recordsTypes';

/**
 * Records header (spec §4.13) — plain white, navy text. The patient name
 * is plain text, the status is plain text with a plain dot, and the
 * print button is kept as-is (pre-existing, no handler). "GSY Pharma Clinical Suite" is the real brand.
 */

interface Props {
  patientName: string;
  referenceId: string;
  status: ConsultationStatus;
  isDark: boolean;
}

export const HeaderSection: React.FC<Props> = ({ patientName, referenceId, status }) => {

  return (
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      mb: 3,
      p: 2.5,
      px: 4,
      borderRadius: '6px',
      bgcolor: '#ffffff',
      border: '1px solid #e2e8f0',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <Box sx={{
          width: 50,
          height: 50,
          borderRadius: '6px',
          bgcolor: 'primary.main',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
        }}>
          <AccountCircleIcon fontSize="large" />
        </Box>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h5" sx={{
              fontWeight: 900,
              fontFamily: 'Outfit, sans-serif',
              color: 'text.primary',
              letterSpacing: -0.5
            }}>
              {patientName}
            </Typography>
            <Box sx={{
              px: 1.5,
              py: 0.25,
              borderRadius: '6px',
              bgcolor: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
               <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 0.5 }}>
                 {referenceId.substring(0, 11).toUpperCase()}
               </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mt: 0.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', letterSpacing: 1.5 }}>
              GSY PHARMA CLINICAL SUITE
            </Typography>
            <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'text.secondary', opacity: 0.3 }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', opacity: 0.7 }}>
              Medical Records Module v2.4
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
        <Box sx={{
          px: 2.5,
          py: 0.8,
          borderRadius: '6px',
          bgcolor: '#f8fafc',
          color: status === 'COMPLETED' ? '#059669' : '#3b82f6',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          gap: 1.2
        }}>
          <Box sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: 'currentColor',
          }} />
          <Typography variant="caption" sx={{ fontWeight: 900 }}>
            {status.replace('_', ' ')}
          </Typography>
        </Box>
        <IconButton sx={{
          width: 44,
          height: 44,
          bgcolor: '#f8fafc',
          color: 'text.secondary',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          transition: 'background-color 0.15s ease, color 0.15s ease',
          '&:hover': { color: 'primary.main', bgcolor: '#eff6ff' }
        }}>
          <PrintOutlinedIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
};
