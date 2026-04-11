import React from 'react';
import { Box, Typography, Chip, Stack, IconButton, styled, alpha, useTheme } from '@mui/material';
import { Clock, Mic } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

const GlassCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  overflow: 'hidden',
  padding: theme.spacing(3),
  display: 'flex',
  flexDirection: 'column',
}));

interface Props {
  patients: DoctorQueueEntry[];
  onSelectPatient: (patient: DoctorQueueEntry) => void;
}

export const DoctorQueueList: React.FC<Props> = ({ patients, onSelectPatient }) => {
  const theme = useTheme();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#f59e0b';
      case 'ARRIVED': return '#3b82f6';
      case 'CALLING': return '#8b5cf6';
      case 'SERVING': return '#ef4444';
      case 'DONE': return '#10b981';
      default: return '#64748b';
    }
  };

  return (
    <GlassCard sx={{ flex: 1, minHeight: 400 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 2 }}>
          NEXT IN LINE
        </Typography>
        <Chip 
          label={`${patients.length} Count`} 
          size="small" 
          sx={{ bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6', fontWeight: 700, fontSize: '0.65rem' }} 
        />
      </Box>
      
      <Stack spacing={1.5} sx={{ overflowY: 'auto', flex: 1, pr: 0.5 }}>
        {patients.length > 0 ? patients.map((entry) => (
          <Box 
            key={entry.id} 
            onClick={() => onSelectPatient(entry)}
            sx={{ 
              p: 2, 
              borderRadius: 4, 
              bgcolor: alpha(theme.palette.divider, 0.03),
              border: `1px solid ${alpha(theme.palette.divider, 0.05)}`,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: alpha(theme.palette.divider, 0.06),
                transform: 'translateX(4px)',
                borderColor: alpha('#3b82f6', 0.3)
              },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ 
                width: 42, height: 42, borderRadius: 2.5, 
                bgcolor: alpha(getStatusColor(entry.status || ''), 0.1),
                color: getStatusColor(entry.status || ''),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 900, fontSize: '0.9rem'
              }}>
                {entry.queue_number}
              </Box>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#fff' }}>{entry.patient_name}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.7rem' }}>
                  <Clock size={10} /> {entry.check_in_time ? new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'} • {entry.queue_type?.toUpperCase()}
                </Typography>
              </Box>
            </Box>
            <IconButton 
              size="small" 
              sx={{ color: alpha('#fff', 0.3), '&:hover': { color: '#3b82f6' } }}
              onClick={(e) => {
                e.stopPropagation();
              }}>
              <Mic size={14} />
            </IconButton>
          </Box>
        )) : (
          <Box sx={{ textAlign: 'center', py: 6, opacity: 0.5 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
              No patients in list
            </Typography>
          </Box>
        )}
      </Stack>
    </GlassCard>
  );
};
