import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Stack, CircularProgress,
  Button, TextField, InputAdornment, IconButton, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Avatar, Divider,
  MenuItem, useTheme
} from '@mui/material';
import {
  Search, RefreshCcw, UserCheck, Mic, Stethoscope,
  CheckCircle, Play, SkipForward, X, Clock, Users, Activity, Trash2
} from 'lucide-react';
import api from '../../../api';
import socket from '../../../socket';
import { PatientInfoStepper } from '../../shared_queueandappointment/PatientInfoStepper';

// ─── Types ───────────────────────────────────────────────────────────
interface QueueEntry {
  id: string;
  queue_number: string;
  status: string;
  patient_first_name: string;
  patient_last_name: string;
  doctor_first_name?: string;
  doctor_last_name?: string;
  queue_type?: string;
  reason_for_visit?: string;
  created_at?: string;
}

// ─── Status Color System ─────────────────────────────────────────────
const STATUS_COLORS: Record<string, { color: string; bg: string; glow: string }> = {
  WAITING:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  glow: 'rgba(245,158,11,0.25)' },
  ARRIVED:   { color: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  glow: 'rgba(59,130,246,0.25)' },
  CALLING:   { color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)',  glow: 'rgba(139,92,246,0.25)' },
  SERVING:   { color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   glow: 'rgba(239,68,68,0.25)' },
  DONE:      { color: '#10b981', bg: 'rgba(16,185,129,0.08)',  glow: 'rgba(16,185,129,0.25)' },
  SKIPPED:   { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
  NO_SHOW:   { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
  CANCELLED: { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
};

const getStatusStyle = (status: string) =>
  STATUS_COLORS[status?.toUpperCase()] || STATUS_COLORS.SKIPPED;

// ─── Theme-aware Glass Card factory ──────────────────────────────────
const getGlassCard = (isDark: boolean) => ({
  background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.55)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(255,255,255,0.7)',
  borderRadius: 4,
  boxShadow: isDark
    ? '0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03)'
    : '0 8px 32px rgba(148,163,184,0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.3s ease',
});

const getGlassCardHover = (isDark: boolean) => ({
  '&:hover': {
    border: isDark ? '1px solid rgba(59,130,246,0.12)' : '1px solid rgba(255,255,255,0.9)',
    boxShadow: isDark
      ? '0 8px 40px rgba(0,0,0,0.25), 0 0 20px rgba(59,130,246,0.06)'
      : '0 12px 40px rgba(148,163,184,0.18), 0 0 0 1px rgba(59,130,246,0.08)',
    transform: 'translateY(-2px)',
  }
});

// ─── Component ───────────────────────────────────────────────────────
export const StaffQueueScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassCard = getGlassCard(isDark);
  const glassCardHover = getGlassCardHover(isDark);
  // Theme-aware helper for subtle borders/backgrounds
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  // Walk-In Multi-Step State (now shared)
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);

  useEffect(() => {
    fetchQueue();
    
    // Connect to WebSocket
    socket.connect();

    const handleUpdate = () => {
      console.log('Real-time update received...');
      fetchQueue();
    };

    // Listen for all possible queue update events
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient:joined', handleUpdate); // Matches backend emission
    socket.on('queue:update', handleUpdate);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient:joined', handleUpdate);
      socket.off('queue:update', handleUpdate);
      socket.disconnect();
    };
  }, []);

  const fetchQueue = async () => {
    try {
      const response = await api.get('/staff/queue');
      const allData: QueueEntry[] = response.data;
      
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const currentData = allData.filter(q => {
        if (!q.created_at) return true;
        const createdAt = new Date(q.created_at);
        const isToday = createdAt >= startOfToday;
        const isActiveState = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING'].includes(q.status);
        return isToday || isActiveState;
      });
      
      setQueue(currentData);
    } catch (err) {
      console.error('Failed to fetch queue', err);
    } finally {
      setLoading(false);
    }
  };


  const handleWalkInOpen = () => {
    setIsWalkInModalOpen(true);
  };

  const handleWalkInClose = () => {
    setIsWalkInModalOpen(false);
  };


  const handleAction = async (id: string, action: string) => {
    try {
      setQueue(prev => prev.map(q => q.id === id ? { ...q, status: action === 'mark-arrived' ? 'ARRIVED' : action === 'call' ? 'CALLING' : action === 'skip' ? 'SKIPPED' : action === 'start-consultation' ? 'SERVING' : q.status } : q));
      await api.post(`/staff/queue/${id}/${action}`);
      fetchQueue();
    } catch (err) {
      console.error(`Action ${action} failed`, err);
      fetchQueue();
    }
  };

  // ─── Derived State ──────────────────────────────────
  const filteredQueue = queue.filter(q => {
    const matchesSearch = `${q.patient_first_name} ${q.patient_last_name} ${q.queue_number}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedEntry = queue.find(q => q.id === selectedEntryId);
  const servingEntry = queue.find(q => q.status === 'SERVING');
  const nextEntry = queue.find(q => ['WAITING', 'ARRIVED'].includes(q.status));

  const stats = {
    total: queue.length,
    waiting: queue.filter(q => q.status === 'WAITING').length,
    arrived: queue.filter(q => q.status === 'ARRIVED').length,
    serving: queue.filter(q => q.status === 'SERVING').length,
    done: queue.filter(q => q.status === 'DONE').length,
    skipped: queue.filter(q => ['SKIPPED', 'NO_SHOW', 'CANCELLED'].includes(q.status)).length,
  };

  // ─── Stat Card ──────────────────────────────────────
  const StatCard = ({ label, value, color, icon: Icon }: any) => (
    <Box
      sx={{
        flex: 1,
        minWidth: 110,
        p: 2.5,
        ...glassCard,
        ...glassCardHover,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.2,
        cursor: 'default',
      }}>
      <Box sx={{
        color,
        p: 1,
        borderRadius: 2,
        bgcolor: `${color}12`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={20} />
      </Box>
      <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1 }}>{value}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 0.5, fontSize: '0.65rem', textTransform: 'uppercase' }}>{label}</Typography>
    </Box>
  );

  // ─── Loading ────────────────────────────────────────
  if (loading && queue.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress sx={{ color: 'primary.main' }} />
      </Box>
    );
  }

  return (
    <Box className="animate-fade-in">

      {/* ─── HEADER ─────────────────────────────────────── */}
      <Box sx={{ mb: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: -0.5 }}>
              Queue Management
            </Typography>
            <Chip
              label="Live"
              size="small"
              icon={<Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#10b981', ml: 1, animation: 'pulse 2s infinite', boxShadow: '0 0 6px rgba(16,185,129,0.6)' }} />}
              sx={{
                bgcolor: 'rgba(16,185,129,0.08)',
                color: '#10b981',
                fontWeight: 700,
                fontSize: '0.7rem',
                border: '1px solid rgba(16,185,129,0.2)',
                backdropFilter: 'blur(8px)',
              }}
            />
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            Monitor, manage, and accelerate daily clinic operations.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<RefreshCcw size={15} />}
            onClick={fetchQueue}
            sx={{
              borderColor: subtle(0.08),
              color: 'text.secondary',
              backdropFilter: 'blur(10px)',
              transition: 'all 0.25s ease',
              '&:hover': {
                borderColor: 'rgba(59,130,246,0.3)',
                bgcolor: 'rgba(59,130,246,0.06)',
                color: 'primary.main',
                boxShadow: '0 0 16px rgba(59,130,246,0.1)',
              }
            }}>
            Refresh
          </Button>
          <Button
            onClick={handleWalkInOpen}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              color: '#fff',
              fontWeight: 600,
              boxShadow: '0 4px 20px rgba(59,130,246,0.35)',
              transition: 'all 0.25s ease',
              '&:hover': {
                boxShadow: '0 6px 28px rgba(59,130,246,0.45)',
                transform: 'translateY(-1px)',
              }
            }}>
            Add Walk-in
          </Button>
        </Stack>
      </Box>

      {/* ─── STATS ROW ──────────────────────────────────── */}
      <Stack direction="row" spacing={2} sx={{
        mb: 5, overflowX: 'auto', pb: 1,
        '&::-webkit-scrollbar': { height: 4 },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.08), borderRadius: 2 },
      }}>
        <StatCard label="Total Today" value={stats.total} color="#94a3b8" icon={Users} />
        <StatCard label="Waiting" value={stats.waiting} color="#f59e0b" icon={Clock} />
        <StatCard label="Arrived" value={stats.arrived} color="#3b82f6" icon={UserCheck} />
        <StatCard label="Serving" value={stats.serving} color="#ef4444" icon={Stethoscope} />
        <StatCard label="Done" value={stats.done} color="#10b981" icon={CheckCircle} />
        <StatCard label="Skipped" value={stats.skipped} color="#64748b" icon={SkipForward} />
      </Stack>

      {/* ─── MAIN LAYOUT ────────────────────────────────── */}
      <Grid container component="div" spacing={3}>

        {/* LEFT: Queue Table */}
        <Grid component="div" size={{ xs: 12, lg: 8 }}>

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
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><Search size={16} color="#64748b" /></InputAdornment>
                }
              }}
            />
            <TextField
              select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              size="small"
              sx={{
                minWidth: 150,
                '& .MuiOutlinedInput-root': {
                  bgcolor: subtle(0.02),
                  borderRadius: 2.5,
                  '& fieldset': { borderColor: subtle(0.06) },
                }
              }}>
              <MenuItem value="ALL">All Statuses</MenuItem>
              <MenuItem value="WAITING">Waiting</MenuItem>
              <MenuItem value="ARRIVED">Arrived</MenuItem>
              <MenuItem value="SERVING">Serving</MenuItem>
              <MenuItem value="DONE">Done</MenuItem>
            </TextField>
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
                          color: 'text.primary', // High contrast text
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
                          #{entry.queue_number}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {entry.patient_first_name} {entry.patient_last_name}
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
                          {entry.doctor_last_name ? `Dr. ${entry.doctor_last_name}` : '—'}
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
                          <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                            {/* Actions for WAITING patients */}
                            {entry.status === 'WAITING' && (
                              <>
                                <Button
                                  size="small" variant="outlined" color="info"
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

                            {/* Actions for ARRIVED patients */}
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

                            {/* Actions for CALLING patients */}
                            {entry.status === 'CALLING' && (
                              <>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.7rem' }}>Calling...</Typography>
                                <IconButton
                                  size="small"
                                  onClick={(e) => { e.stopPropagation(); handleAction(entry.id, 'mark-no-show'); }}
                                  sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}
                                  title="Remove from Queue">
                                  <Trash2 size={14} />
                                </IconButton>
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
        </Grid>

        {/* RIGHT: Live Panel & Detail */}
        <Grid component="div" size={{ xs: 12, lg: 4 }}>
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
              {/* Subtle ambient glow inside */}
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
                      #{servingEntry.queue_number}
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600, mt: 0.5 }}>
                      {servingEntry.patient_first_name} {servingEntry.patient_last_name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                      {servingEntry.doctor_last_name ? `Dr. ${servingEntry.doctor_last_name}` : 'General'}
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
                      {nextEntry.queue_number}
                    </Avatar>
                    <Box>
                      <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
                        {nextEntry.patient_first_name} {nextEntry.patient_last_name}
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

            {/* ─── PATIENT DETAIL ────────────────────────── */}
            {selectedEntry && (
              <Box sx={{ ...glassCard, p: 3, position: 'relative' }}>
                <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                  <IconButton onClick={() => setSelectedEntryId(null)} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}>
                    <X size={16} />
                  </IconButton>
                </Box>

                <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>Patient Details</Typography>

                <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                  <Avatar sx={{
                    width: 52, height: 52,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                    fontWeight: 800, fontSize: '1rem',
                    boxShadow: '0 4px 16px rgba(59,130,246,0.25)',
                  }}>
                    {selectedEntry.patient_first_name[0]}{selectedEntry.patient_last_name[0]}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                      {selectedEntry.patient_first_name} {selectedEntry.patient_last_name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 600, fontSize: '0.8rem' }}>
                      Queue #{selectedEntry.queue_number}
                    </Typography>
                  </Box>
                </Box>

                <Grid container component="div" spacing={2} sx={{ mb: 2 }}>
                  <Grid component="div" size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1 }}>Status</Typography>
                    <Box sx={{ mt: 0.5 }}>
                      <Chip label={selectedEntry.status} size="small" sx={{
                        fontWeight: 700, fontSize: '0.65rem',
                        color: getStatusStyle(selectedEntry.status).color,
                        bgcolor: getStatusStyle(selectedEntry.status).bg,
                        border: `1px solid ${getStatusStyle(selectedEntry.status).color}30`,
                      }} />
                    </Box>
                  </Grid>
                  <Grid component="div" size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1 }}>Doctor</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                      {selectedEntry.doctor_last_name ? `Dr. ${selectedEntry.doctor_last_name}` : 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid component="div" size={{ xs: 12 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 1 }}>Reason</Typography>
                    <Typography variant="body2" sx={{
                      fontWeight: 500, p: 1.5, mt: 0.5,
                      bgcolor: subtle(0.02),
                      borderRadius: 2,
                      border: `1px solid ${subtle(0.04)}`,
                      fontSize: '0.85rem',
                    }}>
                      {selectedEntry.reason_for_visit || 'No reason specified.'}
                    </Typography>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3, borderColor: subtle(0.04) }} />

                <Stack spacing={1.5}>
                  {selectedEntry.status === 'WAITING' && (
                    <Button
                      fullWidth variant="contained" color="info"
                      onClick={() => handleAction(selectedEntry.id, 'mark-arrived')}
                      startIcon={<UserCheck size={18} />}
                      sx={{ py: 1.5, borderRadius: 2, fontWeight: 700 }}>
                      Process Arrival
                    </Button>
                  )}

                  {selectedEntry.status === 'ARRIVED' && (
                    <Stack spacing={1.5}>
                      <Button
                        fullWidth variant="contained" color="secondary"
                        onClick={() => handleAction(selectedEntry.id, 'call')}
                        startIcon={<Mic size={18} />}
                        sx={{ py: 1.5, borderRadius: 2, fontWeight: 700 }}>
                        Call Patient
                      </Button>
                    </Stack>
                  )}

                  {selectedEntry.status === 'CALLING' && (
                    <Box sx={{ p: 2, bgcolor: subtle(0.04), borderRadius: 2, textAlign: 'center' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                        Patient is being called...
                      </Typography>
                    </Box>
                  )}

                  <Stack direction="row" spacing={1.5}>
                    <Button
                      fullWidth variant="text"
                      onClick={() => handleAction(selectedEntry.id, 'skip')}
                      startIcon={<SkipForward size={16} />}
                      sx={{ color: '#f59e0b', py: 1.2, '&:hover': { bgcolor: 'rgba(245,158,11,0.08)' } }}>
                      Skip
                    </Button>
                    <Button
                      fullWidth variant="text"
                      onClick={() => handleAction(selectedEntry.id, 'mark-no-show')}
                      startIcon={<Trash2 size={16} />}
                      sx={{ color: '#ef4444', py: 1.2, '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}>
                      Remove
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}
            <Divider sx={{ my: 3, borderColor: subtle(0.04) }} />
          </Stack>
        </Grid>
      </Grid>

      {/* ─── ADD WALK-IN MULTI-STEP MODAL ───────────────────────── */}
      {/* ─── ADD WALK-IN MULTI-STEP MODAL (Shared) ─────────── */}
      <PatientInfoStepper
        mode="queue"
        open={isWalkInModalOpen}
        onClose={handleWalkInClose}
        onSuccess={fetchQueue}
      />
    </Box>
  );
};

