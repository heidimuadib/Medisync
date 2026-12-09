import React from 'react';
import {
  Box, TextField, TableContainer, Table,
  TableHead, TableRow, TableCell, TableBody, Stack, Button, IconButton, CircularProgress
} from '@mui/material';
import { SkipForward, Trash2, Mic, RotateCcw } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';

/**
 * Staff queue table (spec §4.16). The table stays a table, with the same
 * columns in the same order and the same row actions in the same order
 * calling the same handlers. Status is plain text, not a glowing chip.
 * The icon-only Skip / Remove actions are now labelled buttons, so they
 * are reachable and named keyboard-only.
 */

interface StaffQueueTableProps {
  queue: QueueEntry[];
  filteredQueue: QueueEntry[];
  search: string;
  setSearch: (s: string) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  selectedEntryId: string | null;
  setSelectedEntryId: (id: string | null) => void;
  handleAction: (id: string, action: string) => void;
  actionLoadingId: string | null;
}

const plainCard = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
} as const;

export const StaffQueueTable: React.FC<StaffQueueTableProps> = ({
  filteredQueue, search, setSearch, statusFilter, setStatusFilter,
  selectedEntryId, setSelectedEntryId, handleAction, actionLoadingId
}) => {
  return (
    <Box>
      {/* Search / Filter Bar */}
      <Box sx={{ ...plainCard, p: 2.5, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          label="Search by name or number"
          placeholder="Search by name or number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{
            flexGrow: 1, minWidth: 200,
            '& .MuiOutlinedInput-root': {
              borderRadius: '6px',
            }
          }}
        />
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {[
            { label: 'Active Patients', value: 'ACTIVE' },
            { label: 'Consultation', value: 'CONSULTATION' },
            { label: 'History', value: 'HISTORY' }
          ].map((tab) => (
            <Button
              key={tab.value}
              onClick={() => setStatusFilter(statusFilter === tab.value ? 'ALL' : tab.value)}
              variant={statusFilter === tab.value ? 'contained' : 'outlined'}
              size="small"
              sx={{
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.75rem',
                minWidth: 110,
                px: 2,
                py: 1,
              }}
            >
              {tab.label}
            </Button>
          ))}
        </Stack>
      </Box>

      {/* Queue Table */}
      <Box sx={{ ...plainCard, overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                {['No.', 'Patient', 'Doctor', 'Status', 'Actions'].map((h, i) => (
                  <TableCell
                    key={h}
                    align={i === 4 ? 'right' : 'left'}
                    sx={{
                      bgcolor: '#ffffff',
                      borderBottom: '2px solid #e2e8f0',
                      color: 'text.primary',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      py: 1.5,
                    }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredQueue.map((entry) => {
                return (
                  <TableRow
                    key={entry.id}
                    onClick={() => setSelectedEntryId(entry.id)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: selectedEntryId === entry.id ? '#eff6ff' : 'transparent',
                      '& td': { borderBottom: '1px solid #e2e8f0', py: 1.8 },
                      '&:hover': {
                        bgcolor: '#f8fafc',
                      },
                    }}>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
                      #{entry.queueNumber}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {entry.patient?.firstName} {entry.patient?.lastName}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
                      {entry.doctor?.lastName ? `Dr. ${entry.doctor.lastName}` : '—'}
                    </TableCell>
                    <TableCell sx={{ color: 'text.primary', fontSize: '0.85rem' }}>
                      {entry.status}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', minHeight: 40, alignItems: 'center' }}>
                        {actionLoadingId === entry.id ? (
                          <CircularProgress size={16} sx={{ color: 'primary.main', mx: 2 }} />
                        ) : (
                          <>
                            {entry.status === 'WAITING' && (
                              <>
                                <Button
                                  size="small" variant="outlined" color="primary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-arrived'); }}
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: '6px' }}>
                                  Arrive
                                </Button>
                                <IconButton
                                  size="small"
                                  aria-label="Skip patient"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'skip'); }}
                                  sx={{ color: '#f59e0b' }}
                                >
                                  <SkipForward size={14} />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  aria-label="Remove from queue"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444' }}
                                >
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {entry.status === 'ARRIVED' && (
                              <>
                                <Button
                                  size="small" variant="contained" color="primary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'call'); }}
                                  startIcon={<Mic size={12} />}
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: '6px' }}>
                                  Call
                                </Button>
                                <IconButton
                                  size="small"
                                  aria-label="Skip patient"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'skip'); }}
                                  sx={{ color: '#f59e0b' }}
                                >
                                  <SkipForward size={14} />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  aria-label="Remove from queue"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444' }}
                                >
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {entry.status === 'CALLING' && (
                              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                                <Box component="span" sx={{ fontWeight: 600, fontSize: '0.85rem', color: 'text.secondary' }}>Calling…</Box>
                                <Button
                                  size="small" variant="outlined" color="primary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'call'); }}
                                  startIcon={<RotateCcw size={12} />}
                                  sx={{ fontSize: '0.65rem', py: 0.2, borderRadius: '6px', minWidth: 'auto', px: 1 }}>
                                  Recall
                                </Button>
                              </Stack>
                            )}
                            {entry.status === 'SKIPPED' && (
                              <>
                                <Button
                                  size="small" variant="outlined" color="primary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'rejoin'); }}
                                  startIcon={<RotateCcw size={12} />}
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: '6px' }}>
                                  Rejoin
                                </Button>
                                <IconButton
                                  size="small"
                                  aria-label="Remove from queue"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444' }}
                                >
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {(entry.status === 'DONE' || entry.status === 'SERVING') && (
                              <Box component="span" sx={{ fontWeight: 600, fontSize: '0.85rem', color: 'text.secondary' }}>
                                {entry.status === 'DONE' ? 'Completed' : 'In Consultation'}
                              </Box>
                            )}
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredQueue.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 8, color: 'text.secondary', fontSize: '0.9rem' }}>
                    No queue entries match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
};
