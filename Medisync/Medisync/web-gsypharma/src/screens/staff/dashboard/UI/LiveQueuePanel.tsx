import React from 'react';
import { Box, Typography, Stack, Button, Divider, Avatar, alpha } from '@mui/material';
import { PhoneOutgoing, SkipForward, XCircle, UserPlus, Play } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles';
import { type Patient } from '../brain/useStaffDashboardState';

interface Props {
  queue: Patient[];
  onCallNext: () => void;
  isDark: boolean;
}

export const LiveQueuePanel: React.FC<Props> = ({ queue, onCallNext, isDark }) => {
  const glass = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  const serving = queue.filter(p => p.status === 'SERVING');
  // Next is the first one that is NOT SERVING or COMPLETED
  const next = queue.find(p => ['CALLING', 'ARRIVED', 'WAITING'].includes(p.status) && p.status !== 'SERVING');
  const waitingCount = queue.filter(p => ['WAITING', 'ARRIVED', 'CALLING'].includes(p.status)).length;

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
        <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>Live Queue Operations</Typography>
        <Box sx={{ bgcolor: 'rgba(59,130,246,0.1)', px: 1.5, py: 0.5, borderRadius: 2 }}>
          <Typography variant="caption" sx={{ color: '#3b82f6', fontWeight: 900 }}>{waitingCount} WAITING</Typography>
        </Box>
      </Stack>

      {/* Now Serving */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5 }}>NOW SERVING</Typography>
        {serving.length > 0 ? (
          serving.map(p => (
            <Box key={p.id} sx={{ 
              mt: 1.5, p: 2.5, borderRadius: 3, 
              bgcolor: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)',
              display: 'flex', alignItems: 'center', gap: 2.5
            }}>
              <Avatar sx={{ width: 56, height: 56, bgcolor: '#10b981', color: '#fff', fontWeight: 900, fontSize: '1.2rem', boxShadow: '0 8px 16px rgba(16,185,129,0.3)' }}>
                {p.ticketNumber}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 900 }}>{p.name}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Active Consultation • Station 1</Typography>
              </Box>
              <Button size="small" variant="outlined" color="error" sx={{ borderRadius: 2, fontWeight: 800 }}>End</Button>
            </Box>
          ))
        ) : (
          <Box sx={{ mt: 1.5, p: 3, borderRadius: 3, bgcolor: subtle(0.04), textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>No patients currently being served</Typography>
          </Box>
        )}
      </Box>

      {/* Next in Line */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5 }}>NEXT UP</Typography>
        {next ? (
          <Box sx={{ 
            mt: 1.5, p: 2, borderRadius: 3, 
            bgcolor: subtle(0.04), border: `1px dashed ${subtle(0.15)}`,
            display: 'flex', alignItems: 'center', gap: 2
          }}>
            <Box sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: subtle(0.1), color: 'text.primary', fontWeight: 900 }}>
              {next.ticketNumber}
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{next.name}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>Wait time: {next.waitTime}</Typography>
            </Box>
            <Stack direction="row" spacing={1}>
               <Button onClick={onCallNext} variant="contained" size="small" startIcon={<PhoneOutgoing size={14} />} sx={{ borderRadius: 2, bgcolor: '#3b82f6', fontWeight: 800 }}>
                 Call
               </Button>
               <Button size="small" sx={{ minWidth: 40, p: 0.5, borderRadius: 2, color: 'text.secondary' }}> <SkipForward size={18} /> </Button>
            </Stack>
          </Box>
        ) : (
          <Typography variant="body2" sx={{ p: 2, color: 'text.secondary' }}>Queue is empty</Typography>
        )}
      </Box>

      {/* Queue Actions */}
      <Box sx={{ mt: 'auto' }}>
        <Divider sx={{ mb: 3, borderStyle: 'dashed' }} />
        <Stack direction="row" spacing={2}>
           <Button 
            fullWidth 
            variant="contained" 
            startIcon={<Play size={18} />}
            onClick={onCallNext}
            sx={{ 
              py: 1.5, borderRadius: 3, fontWeight: 900, 
              bgcolor: '#10b981', '&:hover': { bgcolor: '#059669' },
              boxShadow: '0 8px 20px rgba(16,185,129,0.3)'
            }}
           >
             CALL NEXT PATIENT
           </Button>
           <Button 
            variant="outlined" 
            startIcon={<UserPlus size={18} />}
            sx={{ borderRadius: 3, fontWeight: 800, px: 3 }}
           >
             Walk-in
           </Button>
        </Stack>
      </Box>
    </Box>
  );
};
