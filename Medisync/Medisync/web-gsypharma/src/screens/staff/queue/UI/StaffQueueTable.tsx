import React from 'react';
import {
  Box, TextField, TableContainer, Table,
  TableHead, TableRow, TableCell, TableBody, Chip, Stack, Button, IconButton, CircularProgress
} from '@mui/material';
import { SkipForward, Trash2, Mic, RotateCcw } from 'lucide-react';
import type { QueueEntry } from '../brain/queueTypes';
import { getStatusStyle } from '../brain/queueTypes';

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
  glassCard: any;
  subtle: (opacity: number) => string;
  isDark: boolean;
}

export const StaffQueueTable: React.FC<StaffQueueTableProps> = ({
  filteredQueue, search, setSearch, statusFilter, setStatusFilter,
  selectedEntryId, setSelectedEntryId, handleAction, actionLoadingId, glassCard, subtle, isDark
}) => {
  return (
    <Box>
      {/* Search / Filter Bar */}
      <Box sx={{ ...glassCard, p: 2.5, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Search by name or number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{
            flexGrow: 1, minWidth: 200,
            '& .MuiOutlinedInput-root': {
              bgcolor: subtle(0.02),
              borderRadius: 2.5,
              '& fieldset': { borderColor: subtle(0.06) },
              '&:hover fieldset': { borderColor: 'rgba(59,130,246,0.2)' },
              '&.Mui-focused fieldset': { borderColor: 'rgba(59,130,246,0.4)', boxShadow: '0 0 0 3px rgba(59,130,246,0.08)' },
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
                borderRadius: 2.5,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.75rem',
                minWidth: 110,
                px: 2,
                py: 1,
                border: statusFilter === tab.value ? 'none' : `1px solid ${subtle(0.1)}`,
                bgcolor: statusFilter === tab.value ? 'primary.main' : subtle(0.02),
                color: statusFilter === tab.value ? 'white' : 'text.secondary',
                '&:hover': {
                  bgcolor: statusFilter === tab.value ? 'primary.dark' : subtle(0.05),
                  borderColor: 'primary.main',
                }
              }}
            >
              {tab.label}
            </Button>
          ))}
        </Stack>
      </Box>

      {/* Queue Table */}
      <Box sx={{ ...glassCard, overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                {['No.', 'Patient', 'Doctor', 'Status', 'Actions'].map((h, i) => (
                  <TableCell
                    key={h}
                    align={i === 4 ? 'right' : 'left'}
                    sx={{
                      bgcolor: isDark ? '#1e293b' : 'rgba(255,255,255,0.6)',
                      backdropFilter: isDark ? 'none' : 'blur(12px)',
                      borderBottom: `2px solid ${isDark ? subtle(0.08) : 'rgba(148,163,184,0.15)'}`,
                      color: 'text.primary',
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      py: 1.5,
                    }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredQueue.map((entry) => {
                const s = getStatusStyle(entry.status);
                return (
                  <TableRow
                    key={entry.id}
                    onClick={() => setSelectedEntryId(entry.id)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: selectedEntryId === entry.id ? 'rgba(59,130,246,0.06)' : 'transparent',
                      transition: 'all 0.2s ease',
                      '& td': { borderBottom: `1px solid ${subtle(0.03)}`, py: 1.8 },
                      '&:hover': {
                        bgcolor: subtle(0.02),
                        '& td:first-of-type': { color: 'primary.main' },
                      },
                    }}>
                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontFamily: '"Outfit", sans-serif' }}>
                      #{entry.queueNumber}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {entry.patient?.firstName} {entry.patient?.lastName}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
                      {entry.doctor?.lastName ? `Dr. ${entry.doctor.lastName}` : '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={entry.status}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.65rem',
                          letterSpacing: 0.5,
                          color: s.color,
                          bgcolor: s.bg,
                          border: `1px solid ${s.color}30`,
                          boxShadow: `0 0 8px ${s.glow}`,
                          backdropFilter: 'blur(4px)',
                        }}
                      />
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
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: 2 }}>
                                  Arrive
                                </Button>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'skip'); }}
                                  sx={{ color: '#f59e0b', '&:hover': { bgcolor: 'rgba(245,158,11,0.08)' } }}
                                  title="Skip Patient">
                                  <SkipForward size={14} />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}
                                  title="Remove from Queue">
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {entry.status === 'ARRIVED' && (
                              <>
                                <Button
                                  size="small" variant="contained" color="secondary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'call'); }}
                                  startIcon={<Mic size={12} />}
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: 2 }}>
                                  Call
                                </Button>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'skip'); }}
                                  sx={{ color: '#f59e0b', '&:hover': { bgcolor: 'rgba(245,158,11,0.08)' } }}
                                  title="Skip Patient">
                                  <SkipForward size={14} />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}
                                  title="Remove from Queue">
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {entry.status === 'CALLING' && (
                              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                                <Chip label="Calling..." size="small" variant="outlined" sx={{ fontWeight: 600, fontSize: '0.65rem' }} />
                                <Button
                                  size="small" variant="outlined" color="secondary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'call'); }}
                                  startIcon={<RotateCcw size={12} />}
                                  sx={{ fontSize: '0.65rem', py: 0.2, borderRadius: 2, minWidth: 'auto', px: 1 }}>
                                  Recall
                                </Button>
                              </Stack>
                            )}
                            {entry.status === 'SKIPPED' && (
                              <>
                                <Button
                                  size="small" variant="outlined" color="secondary"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'rejoin'); }}
                                  startIcon={<RotateCcw size={12} />}
                                  sx={{ fontSize: '0.7rem', py: 0.5, borderRadius: 2 }}>
                                  Rejoin
                                </Button>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}
                                  title="Remove from Queue">
                                  <Trash2 size={14} />
                                </IconButton>
                              </>
                            )}
                            {(entry.status === 'DONE' || entry.status === 'SERVING') && (
                              <Chip
                                label={entry.status === 'DONE' ? 'Completed' : 'In Consultation'}
                                size="small"
                                sx={{
                                  fontWeight: 700,
                                  fontSize: '0.65rem',
                                  bgcolor: entry.status === 'DONE' ? 'rgba(16,185,129,0.1)' : 'rgba(59,130,246,0.1)',
                                  color: entry.status === 'DONE' ? '#10b981' : '#3b82f6',
                                  border: '1px solid rgba(16,185,129,0.2)'
                                }}
                              />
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
