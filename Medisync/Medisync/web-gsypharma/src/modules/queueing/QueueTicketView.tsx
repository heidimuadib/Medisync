import React from 'react';
import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import type { QueueItem } from './types/queue.types';
import { splitQueue } from './splitQueue';

/**
 * The live queue ticket, presentational half (spec §5). Paper ticket,
 * perforated edge, navy queue numbers in tabular figures, blue only for
 * the Now Serving number.
 *
 * Data comes only from the items passed in. Queue numbers are shown
 * exactly as given — no prefixes, no +100. Derivation is the shared
 * splitQueue, so every surface that shows the ticket agrees.
 *
 * `nameFor` picks the person shown under each number: the public ticket
 * shows the doctor, the doctor's own queue shows the patient.
 */

export interface QueueTicketViewProps {
  items: QueueItem[];
  fetchState: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  nameFor?: (item: QueueItem) => string | undefined;
}

export const QueueTicketView: React.FC<QueueTicketViewProps> = ({
  items,
  fetchState,
  onRetry,
  nameFor,
}) => {
  const { serving: servingList, next: nextList, upcoming } = splitQueue(items);
  const serving = servingList[0] ?? null;
  const next = nextList[0] ?? null;
  const hasActive = serving !== null || next !== null || upcoming.length > 0;
  const nameOf = (item: QueueItem) =>
    nameFor ? nameFor(item) : item.doctorName;

  return (
    <Paper
      role="status"
      aria-live="polite"
      sx={{ p: { xs: 3, sm: 4 }, maxWidth: 520, width: '100%' }}
    >
      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 2 }}>
        Live queue
      </Typography>

      {fetchState === 'loading' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 3 }}>
          <CircularProgress size={24} />
          <Typography>Checking the live queue…</Typography>
        </Box>
      )}

      {fetchState === 'error' && (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>
            Couldn&apos;t load the live queue — the clinic system is unreachable right now.
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Check your connection, then try again.
          </Typography>
          <Button variant="outlined" onClick={onRetry}>
            Try again
          </Button>
        </Box>
      )}

      {fetchState === 'ready' && !hasActive && (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>No one is waiting right now</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            The queue is empty. Check again when you are ready to come in.
          </Typography>
          <Button variant="outlined" onClick={onRetry}>
            Check again
          </Button>
        </Box>
      )}

      {fetchState === 'ready' && hasActive && (
        <Box>
          <Box sx={{ pb: 2 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Now Serving
            </Typography>
            {serving ? (
              <Box>
                <Typography
                  variant="h2"
                  sx={{
                    color: '#3b82f6',
                    fontWeight: 800,
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.1,
                  }}
                >
                  {serving.queueNumber}
                </Typography>
                {nameOf(serving) && (
                  <Typography sx={{ color: 'text.primary' }}>{nameOf(serving)}</Typography>
                )}
              </Box>
            ) : (
              <Typography sx={{ fontWeight: 700, py: 1 }}>
                No one is being served right now
              </Typography>
            )}
          </Box>

          <Box sx={{ borderTop: '1px dashed #cbd5e1', pt: 2 }}>
            {next && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 1 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Next
                </Typography>
                <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  <span>{next.queueNumber}</span>
                  {nameOf(next) && (
                    <span style={{ fontWeight: 400, color: '#475569' }}>
                      {' — '}
                      <span>{nameOf(next)}</span>
                    </span>
                  )}
                </Typography>
              </Box>
            )}
            {upcoming.length > 0 && (
              <Box>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
                  Upcoming
                </Typography>
                {upcoming.map((item) => (
                  <Box
                    key={item.id}
                    sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}
                  >
                    <Typography
                      sx={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {item.queueNumber}
                    </Typography>
                    {nameOf(item) && (
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {nameOf(item)}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      )}
    </Paper>
  );
};
