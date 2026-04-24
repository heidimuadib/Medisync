import React from 'react';
import { Box, Typography, Stack, Button, Divider, Avatar, alpha, Chip, IconButton, Tooltip } from '@mui/material';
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
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
      borderRadius: 6,
      p: 3, 
      height: { lg: 'calc(100vh - 380px)' }, // Fixed height to avoid stretching
      display: 'flex', 
      flexDirection: 'column',
      boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.3)' : '0 20px 40px rgba(148, 163, 184, 0.08)',
      overflow: 'hidden'
    }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 950, letterSpacing: -0.5, display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6', boxShadow: '0 0 10px #3b82f6' }} />
          Live Queue
        </Typography>
        <Chip 
          label={`${waitingCount} WAITING`} 
          size="small"
          sx={{ bgcolor: alpha('#3b82f6', 0.08), color: '#3b82f6', fontWeight: 900, fontSize: '0.6rem', borderRadius: 1.5, height: 20 }}
        />
      </Stack>

      <Box sx={{ flex: 1, overflowY: 'auto', pr: 0.5, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 10 } }}>
        {/* Now Serving */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="overline" sx={{ fontWeight: 900, color: 'text.secondary', letterSpacing: 1.5, fontSize: '0.6rem', opacity: 0.6, display: 'block', mb: 1 }}>
            NOW SERVING
          </Typography>
          {serving.length > 0 ? (
            serving.map(p => (
              <Box key={p.id} sx={{ 
                p: 2, borderRadius: 3.5, 
                background: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.04)',
                border: `1px solid ${alpha('#10b981', 0.2)}`,
                display: 'flex', alignItems: 'center', gap: 2,
                mb: 1
              }}>
                <Avatar sx={{ 
                  width: 44, height: 44, bgcolor: '#10b981', color: '#fff', 
                  fontWeight: 950, fontSize: '1rem', 
                  boxShadow: '0 8px 16px rgba(16,185,129,0.2)',
                }}>
                  {p.ticketNumber}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.2 }}>{p.name}</Typography>
                  <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 800, fontSize: '0.65rem' }}>Active</Typography>
                </Box>
                <Button variant="text" size="small" sx={{ 
                  minWidth: 'auto', borderRadius: 1.5, fontWeight: 900, color: '#ef4444', 
                  fontSize: '0.65rem', px: 1 
                }}>
                  END
                </Button>
              </Box>
            ))
          ) : (
            <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: subtle(0.02), border: `1px dashed ${subtle(0.08)}`, textAlign: 'center' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, opacity: 0.5 }}>No active sessions</Typography>
            </Box>
          )}
        </Box>

        {/* Next in Line */}
        <Box>
          <Typography variant="overline" sx={{ fontWeight: 900, color: 'text.secondary', letterSpacing: 1.5, fontSize: '0.6rem', opacity: 0.6, display: 'block', mb: 1 }}>
            NEXT IN LINE
          </Typography>
          {next ? (
            <Box sx={{ 
              p: 2, borderRadius: 3.5, 
              bgcolor: subtle(0.03), border: `1px solid ${subtle(0.06)}`,
              display: 'flex', alignItems: 'center', gap: 2
            }}>
              <Box sx={{ 
                width: 40, height: 40, borderRadius: 2, bgcolor: subtle(0.08), 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'text.primary', fontWeight: 950, fontSize: '0.9rem'
              }}>
                {next.ticketNumber}
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.2 }}>{next.name}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, fontSize: '0.65rem' }}>Wait: {next.waitTime}</Typography>
              </Box>
              <Stack direction="row" spacing={0.5}>
                 <IconButton size="small" onClick={onCallNext} sx={{ bgcolor: alpha('#3b82f6', 0.08), color: '#3b82f6', '&:hover': { bgcolor: alpha('#3b82f6', 0.15) } }}>
                   <PhoneOutgoing size={14} />
                 </IconButton>
                 <IconButton size="small" sx={{ color: 'text.secondary' }}> <SkipForward size={14} /> </IconButton>
              </Stack>
            </Box>
          ) : (
            <Box sx={{ p: 2, textAlign: 'center', bgcolor: subtle(0.01), borderRadius: 3 }}>
               <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, opacity: 0.4 }}>Queue is empty</Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Queue Actions */}
      <Box sx={{ mt: 3 }}>
        <Stack direction="row" spacing={1.5}>
           <Button 
            fullWidth 
            variant="contained" 
            startIcon={<Play size={16} />}
            onClick={onCallNext}
            sx={{ 
              py: 1.5, borderRadius: 3, fontWeight: 950, fontSize: '0.75rem',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              boxShadow: '0 8px 16px rgba(16,185,129,0.2)',
              '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 12px 20px rgba(16,185,129,0.3)' }
            }}
           >
             CALL NEXT
           </Button>
           <Button 
            variant="outlined" 
            sx={{ 
              minWidth: 48, borderRadius: 3, fontWeight: 900, 
              borderColor: subtle(0.15), color: 'text.primary',
              '&:hover': { borderColor: 'primary.main', bgcolor: subtle(0.03) } 
            }}
           >
             <UserPlus size={18} />
           </Button>
        </Stack>
      </Box>
    </Box>
  );
};
