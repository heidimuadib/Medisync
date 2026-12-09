import React from 'react';
import { Box, Typography, Stack } from '@mui/material';
import type { QueueEntry } from '../brain/queueTypes';

/**
 * Queue control panel — Now Serving and Next in Line, plain (spec §4.16).
 * The number is navy, not red with a glow; no radial gradient blob, no
 * hover lift. This panel never had action buttons — the actions live in
 * the table rows and the patient detail modal, unchanged.
 */

interface StaffQueueControlPanelProps {
  servingEntry?: QueueEntry;
  nextEntries: QueueEntry[];
}

export const StaffQueueControlPanel: React.FC<StaffQueueControlPanelProps> = ({
  servingEntry, nextEntries
}) => {
  return (
    <Stack spacing={3}>
      <Box sx={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '6px',
        boxShadow: 'none',
        p: 3,
      }}>
        {/* Now Serving */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>
            Now Serving
          </Typography>
          {servingEntry ? (
            <Box sx={{ mt: 1.5, p: 3, border: '1px solid #e2e8f0', borderRadius: '6px', textAlign: 'center' }}>
              <Typography variant="h2" sx={{ color: '#0f172a', fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                #{servingEntry.queueNumber}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                {servingEntry.patient?.firstName} {servingEntry.patient?.lastName}
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
              No active consultation.
            </Typography>
          )}
        </Box>

        {/* Next in Line */}
        <Box sx={{ mt: 2.5 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>
            Next in Line
          </Typography>
          {nextEntries.length > 0 ? (
            <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
              {nextEntries.map((entry) => (
                <Box
                  key={entry.id}
                  sx={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '6px',
                    width: 36,
                    height: 36,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    color: 'text.primary',
                  }}
                  title={`${entry.patient?.firstName} ${entry.patient?.lastName} (${entry.status})`}
                >
                  {entry.queueNumber}
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
              Queue is empty.
            </Typography>
          )}
        </Box>
      </Box>
    </Stack>
  );
};
