import React from 'react';
import { Box, Typography, Stack, Button, Avatar, Chip, alpha, IconButton, Tooltip } from '@mui/material';
import { Check, X, Eye, ExternalLink, Calendar } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles';
import { type DashboardAppointment } from '../brain/useStaffDashboardState';

interface Props {
  appointments: DashboardAppointment[];
  onApprove: (id: string) => void;
  onCancel: (id: string) => void;
  isDark: boolean;
}

export const AppointmentPanel: React.FC<Props> = ({ appointments, onApprove, onCancel, isDark }) => {
  const glass = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ 
      background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
      borderRadius: 5,
      p: 3, height: '100%', display: 'flex', flexDirection: 'column' 
    }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>Appointments</Typography>
        <Button size="small" variant="text" sx={{ fontWeight: 800, fontSize: '0.75rem' }}>VIEW ALL</Button>
      </Stack>

      <Stack spacing={2} sx={{ flex: 1, overflowY: 'auto', pr: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 2 } }}>
        {appointments.map(appt => (
          <Box key={appt.id} sx={{ 
            p: 2, borderRadius: 3, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.04)}`,
            transition: 'all 0.2s ease', '&:hover': { bgcolor: subtle(0.05) }
          }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: subtle(0.1), color: 'text.primary', fontWeight: 800, width: 40, height: 40, fontSize: '0.9rem' }}>
                  {appt.patientName.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{appt.patientName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{appt.time} • {appt.doctor}</Typography>
                </Box>
              </Stack>
              <Chip 
                size="small" 
                label={appt.status} 
                sx={{ 
                  height: 20, fontSize: '0.6rem', fontWeight: 900,
                  bgcolor: appt.status === 'PENDING' ? 'rgba(245,158,11,0.1)' : 'rgba(59,130,246,0.1)',
                  color: appt.status === 'PENDING' ? '#f59e0b' : '#3b82f6'
                }} 
              />
            </Stack>

            <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
              {appt.status === 'PENDING' ? (
                <>
                  <Button 
                    size="small" 
                    variant="contained" 
                    onClick={() => onApprove(appt.id)}
                    sx={{ bgcolor: '#3b82f6', borderRadius: 1.5, px: 2, fontWeight: 800, fontSize: '0.7rem' }}
                  >
                    Approve
                  </Button>
                  <Button 
                    size="small" 
                    variant="text" 
                    onClick={() => onCancel(appt.id)}
                    sx={{ color: 'text.secondary', borderRadius: 1.5, fontWeight: 800, fontSize: '0.7rem' }}
                  >
                    Decline
                  </Button>
                </>
              ) : (
                <Button 
                  size="small" 
                  variant="outlined" 
                  startIcon={<ExternalLink size={12} />}
                  sx={{ borderRadius: 1.5, px: 2, fontWeight: 800, fontSize: '0.7rem', color: 'text.secondary', borderColor: subtle(0.1) }}
                >
                  Details
                </Button>
              )}
            </Stack>
          </Box>
        ))}
      </Stack>
      
      <Button 
        fullWidth 
        variant="outlined" 
        startIcon={<Calendar size={18} />}
        sx={{ mt: 3, py: 1.2, borderRadius: 2.5, fontWeight: 800, borderColor: subtle(0.1), color: 'text.primary' }}
      >
        Schedule Appointment
      </Button>
    </Box>
  );
};
