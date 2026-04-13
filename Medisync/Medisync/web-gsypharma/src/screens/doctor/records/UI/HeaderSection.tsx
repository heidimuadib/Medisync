import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { type ConsultationStatus } from '../brain/recordsTypes';

interface Props {
  patientName: string;
  referenceId: string;
  status: ConsultationStatus;
  isDark: boolean;
}

export const HeaderSection: React.FC<Props> = ({ patientName, referenceId, status, isDark }) => {

  return (
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      mb: 3,
      p: 2.5,
      px: 4,
      borderRadius: 5,
      bgcolor: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.6)',
      backdropFilter: 'blur(20px)',
      border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.8)'}`,
      boxShadow: isDark ? '0 10px 40px -10px rgba(0,0,0,0.4)' : '0 10px 40px -10px rgba(0,0,0,0.05)',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <Box sx={{ 
          width: 50, 
          height: 50, 
          borderRadius: 3.5, 
          bgcolor: 'primary.main', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 8px 16px -4px rgba(59, 130, 246, 0.5)'
        }}>
          <AccountCircleIcon fontSize="large" />
        </Box>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h5" sx={{ 
              fontWeight: 900, 
              fontFamily: 'Outfit, sans-serif',
              background: isDark ? 'linear-gradient(90deg, #fff, #94a3b8)' : 'linear-gradient(90deg, #0f172a, #475569)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: -0.5
            }}>
              {patientName}
            </Typography>
            <Box sx={{ 
              px: 1.5, 
              py: 0.25, 
              borderRadius: 1.5, 
              bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`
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
          borderRadius: 3, 
          bgcolor: status === 'COMPLETED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
          color: status === 'COMPLETED' ? '#10b981' : '#3b82f6',
          border: `1px solid ${status === 'COMPLETED' ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.2)'}`,
          display: 'flex',
          alignItems: 'center',
          gap: 1.2
        }}>
          <Box sx={{ 
            width: 8, 
            height: 8, 
            borderRadius: '50%', 
            bgcolor: 'currentColor',
            boxShadow: '0 0 10px currentColor',
            animation: status === 'IN_PROGRESS' ? 'pulse 2s infinite' : 'none',
            '@keyframes pulse': {
              '0%': { opacity: 1, transform: 'scale(1)', boxShadow: '0 0 0px currentColor' },
              '50%': { opacity: 0.5, transform: 'scale(0.8)', boxShadow: '0 0 12px currentColor' },
              '100%': { opacity: 1, transform: 'scale(1)', boxShadow: '0 0 0px currentColor' }
            }
          }} />
          <Typography variant="caption" sx={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1.5 }}>
            {status.replace('_', ' ')}
          </Typography>
        </Box>
        <IconButton sx={{ 
          width: 44,
          height: 44,
          bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
          color: 'text.secondary',
          borderRadius: 2.5,
          transition: 'all 0.2s',
          '&:hover': { color: 'primary.main', bgcolor: 'rgba(59, 130, 246, 0.1)', transform: 'translateY(-2px)' }
        }}>
          <PrintOutlinedIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
};
