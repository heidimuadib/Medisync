import React from 'react';
import { Grid, Box, Typography, Stack, Avatar, Chip, Divider, IconButton, Tooltip, Button } from '@mui/material';
import { Clock, MapPin, Video, Info, Edit3, Trash2, ArrowRight } from 'lucide-react';
import { type Appointment, STATUS_CONFIG } from '../brain/appointment-core';
import { getGlassStyle, getSubtle, getStatusIcon } from './glassStyles.tsx';

interface Props {
  appointments: Appointment[];
  isDark: boolean;
  onSelect: (apt: Appointment) => void;
}

export const AppointmentCardList: React.FC<Props> = ({ appointments, isDark, onSelect }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ 
      display: 'grid', 
      gridTemplateColumns: { 
        xs: '1fr', 
        sm: '1fr 1fr', 
        md: '1fr 1fr', 
        lg: '1fr 1fr 1fr' 
      }, 
      gap: 2.5,
      maxWidth: 1200
    }}>
      {appointments.map((apt) => {
        const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
        return (
          <Box key={apt.id} 
            onClick={() => onSelect(apt)}
            sx={{ 
              ...glassStyle, p: 2, 
              border: `1px solid ${sc.color}20`,
              position: 'relative', overflow: 'hidden',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: `0 12px 24px ${sc.color}15`,
                borderColor: sc.color
              }
            }}>
            <Box sx={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', bgcolor: sc.color }} />
            
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Avatar 
                  src={apt.doctorAvatar} 
                  sx={{ width: 44, height: 44, border: `1px solid ${sc.color}30` }}>
                  {apt.doctorName.replace('Dr. ', '').charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{apt.doctorName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{apt.specialization}</Typography>
                </Box>
              </Stack>
              <Chip 
                size="small"
                icon={getStatusIcon(apt.status)} 
                label={sc.label} 
                sx={{ 
                  bgcolor: sc.bg, color: sc.color, fontWeight: 900, 
                  fontSize: '0.65rem', height: 22, borderRadius: 1.5 
                }} 
              />
            </Stack>

            <Stack direction="row" spacing={3} sx={{ mb: 2, px: 0.5 }}>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.6rem', letterSpacing: 0.5, mb: 0.2, display: 'block' }}>
                  TIME
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                  <Clock size={14} color={sc.color} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{apt.time}</Typography>
                </Box>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.6rem', letterSpacing: 0.5, mb: 0.2, display: 'block' }}>
                  MODE
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                  {apt.type === 'VIRTUAL' ? <Video size={14} color="#8b5cf6" /> : <MapPin size={14} color="#3b82f6" />}
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {apt.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}
                  </Typography>
                </Box>
              </Box>
            </Stack>

            <Divider sx={{ mb: 2, borderStyle: 'dotted', borderColor: subtle(0.1) }} />
            
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Tooltip title="View Details">
                  <IconButton size="small" sx={{ p: 0.5, bgcolor: subtle(0.04) }}><Info size={16} /></IconButton>
                </Tooltip>
                {apt.status === 'PENDING' && (
                  <Tooltip title="Reschedule">
                    <IconButton size="small" sx={{ p: 0.5, bgcolor: subtle(0.04) }}><Edit3 size={16} /></IconButton>
                  </Tooltip>
                )}
                <Tooltip title="Cancel">
                  <IconButton size="small" sx={{ p: 0.5, color: 'error.main', bgcolor: 'rgba(239, 68, 68, 0.05)' }}><Trash2 size={16} /></IconButton>
                </Tooltip>
              </Box>
              
              {apt.status === 'APPROVED' && (
                <Button 
                  size="small"
                  variant="text" 
                  endIcon={<ArrowRight size={14} />} 
                  sx={{ fontWeight: 800, fontSize: '0.75rem', py: 0, minHeight: 0, color: sc.color }}>
                  Join
                </Button>
              )}
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
};
