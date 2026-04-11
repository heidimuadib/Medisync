import React from 'react';
import { Box, Typography, Stack, Divider, Avatar, Grid, Button, IconButton, Chip } from '@mui/material';
import { Activity, X, UserCheck, Mic, SkipForward, Trash2 } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';
import { getStatusStyle } from '../brain/queueTypes';

interface StaffQueueControlPanelProps {
  servingEntry?: QueueEntry;
  nextEntries: QueueEntry[];
  glassCard: any;
  subtle: (opacity: number) => string;
  isDark: boolean;
}

export const StaffQueueControlPanel: React.FC<StaffQueueControlPanelProps> = ({
  servingEntry, nextEntries, glassCard, subtle, isDark
}) => {
  return (
    <Stack spacing={3}>
      {/* ─── CENTER STAGE ──────────────────────────── */}
      <Box sx={{
        ...glassCard,
        p: 3,
        border: `1px solid ${isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.12)'}`,
        boxShadow: isDark
          ? '0 8px 40px rgba(0,0,0,0.25), 0 0 40px rgba(59,130,246,0.06)'
          : '0 2px 12px rgba(0,0,0,0.04), 0 4px 24px rgba(59,130,246,0.06)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <Box sx={{
          position: 'absolute', top: -40, right: -40, width: 120, height: 120,
          background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <Typography variant="h6" sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, position: 'relative' }}>
          <Activity size={18} color="#3b82f6" /> Center Stage
        </Typography>

        {/* Now Serving */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 700, fontSize: '0.6rem' }}>
            Now Serving
          </Typography>
          {servingEntry ? (
            <Box sx={{
              mt: 1.5, p: 3,
              bgcolor: 'rgba(239,68,68,0.06)',
              borderRadius: 3,
              border: '1px solid rgba(239,68,68,0.15)',
              boxShadow: '0 0 30px rgba(239,68,68,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Typography variant="h2" sx={{
                color: '#ef4444',
                fontWeight: 900,
                fontFamily: '"Outfit", sans-serif',
                textShadow: '0 0 20px rgba(239,68,68,0.3)',
                lineHeight: 1
              }}>
                #{servingEntry.queueNumber}
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary', fontStyle: 'italic', opacity: 0.7 }}>
              No active consultation.
            </Typography>
          )}
        </Box>

        <Divider sx={{ borderColor: subtle(0.04) }} />

        {/* Next in Line */}
        <Box sx={{ mt: 2.5 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 700, fontSize: '0.6rem' }}>
            Next in Line
          </Typography>
          {nextEntries.length > 0 ? (
            <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
              {nextEntries.map((entry) => (
                <Box
                  key={entry.id}
                  sx={{
                    bgcolor: entry.status === 'ARRIVED' ? 'rgba(59,130,246,0.1)' : 'rgba(148,163,184,0.06)',
                    color: entry.status === 'ARRIVED' ? '#3b82f6' : 'text.secondary',
                    fontWeight: 800,
                    border: entry.status === 'ARRIVED' ? '1px solid rgba(59,130,246,0.2)' : '1px solid rgba(148,163,184,0.1)',
                    width: 36,
                    height: 36,
                    borderRadius: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.9rem',
                    transition: 'all 0.2s',
                    position: 'relative',
                    '&:hover': {
                       bgcolor: 'rgba(59,130,246,0.15)',
                       transform: 'translateY(-2px)'
                    }
                  }}
                  title={`${entry.patient?.firstName} ${entry.patient?.lastName} (${entry.status})`}
                >
                   {entry.queueNumber}
                   {entry.status === 'ARRIVED' && (
                     <Box sx={{ 
                       position: 'absolute', top: -2, right: -2, width: 8, height: 8, 
                       bgcolor: '#10b981', borderRadius: '50%', border: '2px solid white' 
                     }} />
                   )}
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary', fontStyle: 'italic', opacity: 0.7 }}>
              Queue is empty.
            </Typography>
          )}
        </Box>
      </Box>
    </Stack>
  );
};
