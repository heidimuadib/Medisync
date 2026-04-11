import React from 'react';
import { Grid, Box, Typography, Stack, Avatar, Chip, Divider, IconButton, Tooltip, Button } from '@mui/material';
import { Clock, MapPin, Video, Info, Edit3, Trash2, ArrowRight } from 'lucide-react';
import { type Appointment, STATUS_CONFIG } from '../brain/appointment-core';
import { getGlassStyle, getSubtle, getStatusIcon } from './glassStyles.tsx';

interface Props {
  appointments: Appointment[];
  isDark: boolean;
}

export const AppointmentCardList: React.FC<Props> = ({ appointments, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Grid container spacing={3}>
      {appointments.map((apt) => {
        const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.PENDING;
        return (
          <Grid xs={12} md={6} key={apt.id}>
            <Box sx={{ 
              ...glassStyle, p: 3, 
              border: `1px solid ${sc.color}30`,
              position: 'relative', overflow: 'hidden',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: `0 20px 40px ${sc.color}15`,
                borderColor: sc.color
              }
            }}>
              <Box sx={{ position: 'absolute', top: 0, left: 0, width: 4, height: '100%', bgcolor: sc.color }} />
              
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
                  <Avatar 
                    src={apt.doctorAvatar} 
                    sx={{ width: 64, height: 64, border: `2px solid ${sc.color}40`, boxShadow: `0 8px 16px ${sc.color}20` }}>
                    {apt.doctorName.replace('Dr. ', '').charAt(0)}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, fontSize: '1.25rem', color: 'text.primary' }}>{apt.doctorName}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{apt.specialization}</Typography>
                  </Box>
                </Stack>
                <Chip 
                  icon={getStatusIcon(apt.status)} 
                  label={sc.label} 
                  sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 900, px: 1, borderRadius: 2.5, border: `1px solid ${sc.color}20` }} 
                />
              </Stack>

              <Stack direction="row" spacing={4} sx={{ mb: 3, px: 1 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5, fontWeight: 700 }}>
                    <Edit3 size={12} /> APPOINTMENT TIME
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Clock size={16} color={sc.color} /> {apt.time}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5, fontWeight: 700 }}>
                    <MapPin size={12} /> TYPE / MODE
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 1 }}>
                    {apt.type === 'VIRTUAL' ? <Video size={16} color="#8b5cf6" /> : <MapPin size={16} color="#3b82f6" />}
                    {apt.type === 'VIRTUAL' ? 'Teleconsult' : 'In-Clinic'}
                  </Typography>
                </Box>
              </Stack>

              <Divider sx={{ mb: 3, borderStyle: 'dashed', borderColor: subtle(0.08) }} />
              
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Tooltip title="View Details">
                    <IconButton size="small" sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}><Info size={18} /></IconButton>
                  </Tooltip>
                  {apt.status === 'PENDING' && (
                    <Tooltip title="Reschedule">
                      <IconButton size="small" sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}><Edit3 size={18} /></IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title="Cancel">
                    <IconButton size="small" sx={{ color: 'error.main', bgcolor: 'rgba(239, 68, 68, 0.08)', '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.15)' } }}><Trash2 size={18} /></IconButton>
                  </Tooltip>
                </Box>
                
                {apt.status === 'APPROVED' && (
                  <Button 
                    variant="text" 
                    endIcon={<ArrowRight size={16} />} 
                    sx={{ fontWeight: 800, color: sc.color, '&:hover': { bgcolor: sc.bg } }}>
                    Join Room
                  </Button>
                )}
              </Stack>
            </Box>
          </Grid>
        );
      })}
    </Grid>
  );
};
