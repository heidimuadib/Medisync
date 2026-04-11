import React from 'react';
import { Box, Typography, Stack, Divider, Avatar, Grid, Button, IconButton, Chip } from '@mui/material';
import { Activity, X, UserCheck, Mic, SkipForward, Trash2 } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';
import { getStatusStyle } from '../brain/queueTypes';

interface StaffQueueControlPanelProps {
  servingEntry?: QueueEntry;
  nextEntry?: QueueEntry;
  glassCard: any;
  subtle: (opacity: number) => string;
  isDark: boolean;
}

export const StaffQueueControlPanel: React.FC<StaffQueueControlPanelProps> = ({
  servingEntry, nextEntry, glassCard, subtle, isDark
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
              mt: 1.5, p: 2.5,
              bgcolor: 'rgba(239,68,68,0.06)',
              borderRadius: 3,
              border: '1px solid rgba(239,68,68,0.15)',
              boxShadow: '0 0 30px rgba(239,68,68,0.08)',
            }}>
              <Typography variant="h4" sx={{
                color: '#ef4444',
                fontWeight: 900,
                fontFamily: '"Outfit", sans-serif',
                textShadow: '0 0 20px rgba(239,68,68,0.3)',
              }}>
                #{servingEntry.queueNumber}
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600, mt: 0.5 }}>
                {servingEntry.patient?.firstName} {servingEntry.patient?.lastName}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                {servingEntry.doctor?.lastName ? `Dr. ${servingEntry.doctor.lastName}` : 'General'}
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
          {nextEntry ? (
            <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{
                bgcolor: 'rgba(59,130,246,0.1)',
                color: 'primary.main',
                fontWeight: 800,
                border: '1px solid rgba(59,130,246,0.2)',
                width: 44, height: 44,
              }}>
                {nextEntry.queueNumber}
              </Avatar>
              <Box>
                <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  {nextEntry.patient?.firstName} {nextEntry.patient?.lastName}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                  Status: {nextEntry.status}
                </Typography>
              </Box>
            </Box>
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
