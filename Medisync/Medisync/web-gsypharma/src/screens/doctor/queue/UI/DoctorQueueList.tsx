import React from 'react';
import { Box, Typography, Chip, Stack, IconButton, styled, alpha } from '@mui/material';
import { Clock, Mic, ChevronRight } from 'lucide-react';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

const GlassCard = styled(Box)(({ theme }) => ({
  background: alpha(theme.palette.background.paper, 0.05),
  backdropFilter: 'blur(20px)',
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 24,
  padding: theme.spacing(3),
  display: 'flex',
  flexDirection: 'column',
}));

const PatientCard = styled(Box)(({ theme }) => ({
  flexShrink: 0,
  width: 280,
  padding: theme.spacing(2.5),
  borderRadius: 20,
  background: alpha(theme.palette.background.paper, 0.03),
  border: `1px solid ${alpha(theme.palette.divider, 0.08)}`,
  cursor: 'pointer',
  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  position: 'relative',
  '&:hover': {
    background: alpha(theme.palette.background.paper, 0.06),
    transform: 'translateY(-6px)',
    borderColor: alpha('#3b82f6', 0.4),
    boxShadow: `0 12px 30px ${alpha('#000', 0.3)}`,
  }
}));

interface Props {
  patients: DoctorQueueEntry[];
  onSelectPatient: (patient: DoctorQueueEntry) => void;
  currentFilter: string;
}

export const DoctorQueueList: React.FC<Props> = ({ patients, onSelectPatient, currentFilter }) => {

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
    <GlassCard>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 900, letterSpacing: 3 }}>
            {currentFilter === 'ALL' ? 'ALL PATIENTS' : 
             currentFilter === 'SERVING' ? 'SERVING PATIENTS' :
             currentFilter === 'DONE' ? 'DONE PATIENTS' : 'NEXT IN LINE'}
          </Typography>
          <Chip
            label={patients.length}
            size="small"
            sx={{ bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6', fontWeight: 900, fontSize: '0.75rem', height: 22, px: 0.5 }}
          />
        </Stack>
      </Box>

      <Box
        sx={{
          display: 'flex',
          gap: 2,
          overflowX: 'auto',
          pb: 2,
          px: 1,
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {patients.length > 0 ? patients.map((entry) => (
          <PatientCard
            key={entry.id}
            onClick={() => onSelectPatient(entry)}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box sx={{
                width: 48, height: 48, borderRadius: 3,
                bgcolor: alpha(getStatusColor(entry.status || ''), 0.1),
                color: getStatusColor(entry.status || ''),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 900, fontSize: '1.2rem',
                border: `1px solid ${alpha(getStatusColor(entry.status || ''), 0.2)}`
              }}>
                {entry.queue_number}
              </Box>
              <IconButton
                size="small"
                sx={{ color: alpha('#fff', 0.2), '&:hover': { color: '#3b82f6' } }}
                onClick={(e) => {
                  e.stopPropagation();
                }}>
                <Mic size={16} />
              </IconButton>
            </Box>

            <Box>
              <Typography variant="h6" noWrap sx={{ fontWeight: 900, color: '#fff', fontSize: '1.1rem', mb: 0.5 }}>
                {entry.patient_name}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem', fontWeight: 700 }}>
                  <Clock size={12} /> {entry.check_in_time ? new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '---'}
                </Typography>
                <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.2)' }} />
                <Typography variant="caption" sx={{ color: '#3b82f6', fontWeight: 900, fontSize: '0.7rem', letterSpacing: 1 }}>
                  {entry.queue_type?.toUpperCase()}
                </Typography>
              </Stack>
            </Box>

            <Box sx={{ mt: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
              <Box sx={{
                display: 'flex', alignItems: 'center', gap: 0.5,
                color: alpha('#3b82f6', 0.6), fontSize: '0.7rem', fontWeight: 700
              }}>
                View Profile <ChevronRight size={12} />
              </Box>
            </Box>
          </PatientCard>
        )) : (
          <Box sx={{ width: '100%', py: 8, textAlign: 'center', opacity: 0.4 }}>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontStyle: 'italic', letterSpacing: 1 }}>
              No candidates in the upcoming queue
            </Typography>
          </Box>
        )}
      </Box>
    </GlassCard>
  );
};
