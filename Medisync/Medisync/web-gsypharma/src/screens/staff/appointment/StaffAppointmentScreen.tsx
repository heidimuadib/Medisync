import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Grid, Chip, Stack, CircularProgress,
  Button, TextField, InputAdornment, Avatar, Divider, MenuItem,
  useTheme, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Tooltip,
} from '@mui/material';
import {
  Search, RefreshCcw, Calendar, Clock, Users, CheckCircle, XCircle,
  ChevronLeft, ChevronRight, Plus,
  CalendarDays, LayoutGrid, AlertCircle, UserCheck, Stethoscope,
  FileText, Phone, Mail, MapPin, ArrowRight
} from 'lucide-react';
import api from '../../../api';
import { PatientInfoStepper } from '../../shared_queueandappointment/PatientInfoStepper';

// ─── Types ───────────────────────────────────────────────────────────
interface Appointment {
  id: string;
  appointment_date: string;
  status: string;
  reason_for_visit: string;
  created_at: string;
  patient_id: string;
  patient_first_name: string;
  patient_middle_name?: string;
  patient_last_name: string;
  patient_phone?: string;
  patient_date_of_birth?: string;
  patient_gender?: string;
  patient_address?: string;
  patient_email?: string;
  patient_email_direct?: string;
  patient_relationship_to_user?: string;
  doctor_first_name: string;
  doctor_middle_name?: string;
  doctor_last_name: string;
  doctor_specialization?: string;
  primary_user_first_name?: string;
  primary_user_last_name?: string;
  primary_user_email?: string;
  primary_user_phone?: string;
}

// ─── Status Config ───────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; glow: string; icon: React.ReactNode }> = {
  PENDING:   { label: 'Pending',   color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  glow: 'rgba(245,158,11,0.25)', icon: <Clock size={14} /> },
  APPROVED:  { label: 'Approved',  color: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  glow: 'rgba(59,130,246,0.25)', icon: <CheckCircle size={14} /> },
  COMPLETED: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.08)',  glow: 'rgba(16,185,129,0.25)', icon: <UserCheck size={14} /> },
  CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   glow: 'rgba(239,68,68,0.25)',  icon: <XCircle size={14} /> },
  NO_SHOW:   { label: 'No Show',   color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)', icon: <AlertCircle size={14} /> },
  REJECTED:  { label: 'Rejected',  color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   glow: 'rgba(239,68,68,0.25)',  icon: <XCircle size={14} /> },
};

const getStatusConfig = (status: string) =>
  STATUS_CONFIG[status?.toUpperCase()] || STATUS_CONFIG.PENDING;

// ─── Glass Card Helpers ──────────────────────────────────────────────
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

// ─── Calendar Helpers ────────────────────────────────────────────────
const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ─── Component ───────────────────────────────────────────────────────
export const StaffAppointmentScreen: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glassCard = getGlassCard(isDark);
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  // ─── State ─────────────────────────────────────────────────────────
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'calendar'>('cards');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedCalDay, setSelectedCalDay] = useState<number | null>(null);

  // Detail modal
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Action modals
  const [actionType, setActionType] = useState<'approve' | 'cancel' | 'reschedule' | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [isActioning, setIsActioning] = useState(false);

  // ─── Data Fetching ─────────────────────────────────────────────────
  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const response = await api.get('/staff/appointments');
      setAppointments(response.data || []);
    } catch (err) {
      console.error('Failed to fetch appointments', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Filtering ─────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    let result = [...appointments];
    if (statusFilter !== 'ALL') result = result.filter(a => a.status?.toUpperCase() === statusFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a =>
        `${a.patient_first_name} ${a.patient_last_name}`.toLowerCase().includes(q) ||
        (a.patient_email || '').toLowerCase().includes(q) ||
        (a.reason_for_visit || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [appointments, statusFilter, searchQuery]);

  // Special data for calendar that ignores status filter but respects search
  const calendarFiltered = useMemo(() => {
    let result = [...appointments];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a =>
        `${a.patient_first_name} ${a.patient_last_name}`.toLowerCase().includes(q) ||
        (a.patient_email || '').toLowerCase().includes(q) ||
        (a.reason_for_visit || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [appointments, searchQuery]);

  // ─── Stats ─────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const s = { total: 0, PENDING: 0, APPROVED: 0, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0 };
    
    // In calendar mode, show stats for the visible month
    // In card mode, show stats for the filtered list
    const source = viewMode === 'calendar' ? calendarFiltered : filtered;
    const prefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;

    source.forEach(a => {
      // If calendar mode, only count if it's in the current month
      if (viewMode === 'calendar' && !a.appointment_date?.startsWith(prefix)) return;
      
      const st = a.status?.toUpperCase();
      s.total++;
      if (st && st in s) (s as any)[st]++;
    });
    return s;
  }, [filtered, calendarFiltered, viewMode, calYear, calMonth]);

  // ─── Calendar data ─────────────────────────────────────────────────
  const calendarData = useMemo(() => {
    const map: Record<string, Appointment[]> = {};
    const prefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
    calendarFiltered.forEach(a => {
      if (a.appointment_date?.startsWith(prefix)) {
        const day = parseInt(a.appointment_date.split('-')[2], 10);
        if (!map[day]) map[day] = [];
        map[day].push(a);
      }
    });
    return map;
  }, [calendarFiltered, calYear, calMonth]);

  // ─── Actions ───────────────────────────────────────────────────────
  const handleAction = async (appointment: Appointment, action: 'approve' | 'cancel' | 'reschedule') => {
    if (action === 'approve') {
      setIsActioning(true);
      try {
        await api.patch(`/staff/appointments/${appointment.id}`, { status: 'APPROVED' });
        fetchAppointments();
        setDetailOpen(false);
      } catch (err: any) {
        alert(err.response?.data?.message || 'Failed to approve');
      } finally {
        setIsActioning(false);
      }
    } else {
      setSelectedAppointment(appointment);
      setActionType(action);
    }
  };

  const submitAction = async () => {
    if (!selectedAppointment || !actionType) return;
    setIsActioning(true);
    try {
      if (actionType === 'cancel') {
        await api.patch(`/staff/appointments/${selectedAppointment.id}`, { status: 'CANCELLED', reason: cancelReason });
      }
      // reschedule: cancel old + create new is common pattern, but for now just update date
      setActionType(null);
      setCancelReason('');
      setRescheduleDate('');
      setDetailOpen(false);
      fetchAppointments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setIsActioning(false);
    }
  };

  // ─── Stat Card Component ───────────────────────────────────────────
  const StatCard = ({ label, count, color, bg, icon, active, onClick }: {
    label: string; count: number; color: string; bg: string; icon: React.ReactNode; active?: boolean; onClick: () => void;
  }) => {
    const isCalendar = viewMode === 'calendar';
    return (
      <Box onClick={isCalendar ? undefined : onClick} sx={{
        ...glassCard, p: 2.5,
        cursor: isCalendar ? 'default' : 'pointer',
        flex: 1, minWidth: 120,
        border: active && !isCalendar ? `1.5px solid ${color}` : glassCard.border,
        bgcolor: active && !isCalendar ? bg : glassCard.background,
        transition: 'all 0.3s ease',
        '&:hover': !isCalendar ? {
          transform: 'translateY(-2px)',
          boxShadow: `0 8px 24px ${bg}`,
          border: `1px solid ${color}40`,
        } : {},
      }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, color, lineHeight: 1, mb: 0.5 }}>{count}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: 0.8 }}>{label}</Typography>
          </Box>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: bg, color, display: 'flex' }}>{icon}</Box>
        </Stack>
      </Box>
    );
  };

  // ─── Appointment Card ─────────────────────────────────────────────
  const AppointmentCard = ({ apt }: { apt: Appointment }) => {
    const sc = getStatusConfig(apt.status);
    const patientName = `${apt.patient_first_name} ${apt.patient_last_name}`;
    const doctorName = `Dr. ${apt.doctor_first_name} ${apt.doctor_last_name}`;
    const isUpper = apt.status?.toUpperCase();

    return (
      <Box sx={{
        ...glassCard, p: 0, overflow: 'hidden', cursor: 'pointer',
        '&:hover': {
          transform: 'translateY(-3px)',
          border: isDark ? `1px solid rgba(59,130,246,0.12)` : `1px solid rgba(59,130,246,0.2)`,
          boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.3)' : '0 12px 40px rgba(148,163,184,0.2)',
        },
      }} onClick={() => { setSelectedAppointment(apt); setDetailOpen(true); }}>
        {/* Top Status Bar */}
        <Box sx={{ height: 3, width: '100%', bgcolor: sc.color }} />

        <Box sx={{ p: 2.5 }}>
          {/* Header row: patient + status */}
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar sx={{
                width: 42, height: 42, fontWeight: 800, fontSize: '0.85rem',
                bgcolor: `${sc.color}15`, color: sc.color,
              }}>
                {apt.patient_first_name?.[0]}{apt.patient_last_name?.[0]}
              </Avatar>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}>{patientName}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>{apt.patient_email || apt.patient_email_direct || 'No email'}</Typography>
              </Box>
            </Stack>
            <Chip
              icon={<Box sx={{ display: 'flex', color: sc.color }}>{sc.icon}</Box>}
              label={sc.label}
              size="small"
              sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: '0.65rem', border: `1px solid ${sc.color}20`, '& .MuiChip-icon': { ml: 0.5 } }}
            />
          </Stack>

          {/* Details */}
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Stethoscope size={13} color={isDark ? '#94a3b8' : '#64748b'} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>{doctorName}</Typography>
              {apt.doctor_specialization && (
                <Chip label={apt.doctor_specialization} size="small" sx={{ height: 18, fontSize: '0.55rem', bgcolor: subtle(0.04), color: 'text.secondary' }} />
              )}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Calendar size={13} color={isDark ? '#94a3b8' : '#64748b'} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                {new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </Typography>
            </Stack>
            {apt.reason_for_visit && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                <FileText size={13} color={isDark ? '#94a3b8' : '#64748b'} style={{ marginTop: 1 }} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 400, lineHeight: 1.3 }} noWrap>{apt.reason_for_visit}</Typography>
              </Stack>
            )}
          </Stack>

          {/* Action buttons */}
          {(isUpper === 'PENDING' || isUpper === 'APPROVED') && (
            <>
              <Divider sx={{ my: 2, borderColor: subtle(0.04) }} />
              <Stack direction="row" spacing={1}>
                {isUpper === 'PENDING' && (
                  <>
                    <Button
                      size="small" variant="contained" fullWidth
                      onClick={(e) => { e.stopPropagation(); handleAction(apt, 'approve'); }}
                      sx={{
                        fontWeight: 700, fontSize: '0.7rem', py: 0.8, borderRadius: 2,
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        boxShadow: '0 3px 10px rgba(16,185,129,0.3)',
                      }}>
                      Approve
                    </Button>
                    <Button
                      size="small" variant="outlined" fullWidth
                      onClick={(e) => { e.stopPropagation(); handleAction(apt, 'cancel'); }}
                      sx={{ fontWeight: 700, fontSize: '0.7rem', py: 0.8, borderRadius: 2, borderColor: '#ef4444', color: '#ef4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}>
                      Decline
                    </Button>
                  </>
                )}
                {isUpper === 'APPROVED' && (
                  <Button
                    size="small" variant="outlined" fullWidth
                    onClick={(e) => { e.stopPropagation(); handleAction(apt, 'cancel'); }}
                    sx={{ fontWeight: 700, fontSize: '0.7rem', py: 0.8, borderRadius: 2, borderColor: subtle(0.12), color: 'text.secondary' }}>
                    Cancel Appointment
                  </Button>
                )}
              </Stack>
            </>
          )}
        </Box>
      </Box>
    );
  };

  // ─── Calendar View ─────────────────────────────────────────────────
  const renderCalendar = () => {
    const totalDays = getDaysInMonth(calYear, calMonth);
    const firstDay = getFirstDayOfMonth(calYear, calMonth);

    // Build all cells (empties + day cells)
    const dayCells: React.ReactNode[] = [];

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      dayCells.push(<Box key={`empty-${i}`} />);
    }

    for (let d = 1; d <= totalDays; d++) {
      const dayAppts = calendarData[d] || [];
      const isToday = d === now.getDate() && calMonth === now.getMonth() && calYear === now.getFullYear();
      const isSelected = d === selectedCalDay;
      const hasPending = dayAppts.some(a => a.status?.toUpperCase() === 'PENDING');
      const hasApproved = dayAppts.some(a => a.status?.toUpperCase() === 'APPROVED');
      const hasCompleted = dayAppts.some(a => a.status?.toUpperCase() === 'COMPLETED');

      dayCells.push(
        <Box
          key={d}
          onClick={() => setSelectedCalDay(isSelected ? null : d)}
          sx={{
            minHeight: 80, p: 1, cursor: 'pointer', borderRadius: 2.5,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start',
            pt: 1.5,
            bgcolor: isSelected ? 'rgba(59,130,246,0.12)' : isToday ? subtle(0.04) : subtle(0.015),
            border: isToday
              ? '2px solid rgba(59,130,246,0.5)'
              : isSelected
                ? '2px solid rgba(59,130,246,0.3)'
                : `1px solid ${subtle(0.04)}`,
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: subtle(0.06),
              transform: 'scale(1.02)',
              boxShadow: `0 4px 16px ${subtle(0.08)}`,
            },
          }}>
          <Typography sx={{
            fontWeight: isToday ? 800 : 500,
            fontSize: '0.85rem',
            color: isToday ? 'primary.main' : isSelected ? 'primary.main' : 'text.primary',
            mb: 0.5,
          }}>
            {d}
          </Typography>

          {/* Status dots */}
          {dayAppts.length > 0 && (
            <Stack direction="row" spacing={0.4} sx={{ mb: 0.3 }}>
              {hasPending && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#f59e0b', boxShadow: '0 0 4px rgba(245,158,11,0.4)' }} />}
              {hasApproved && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#3b82f6', boxShadow: '0 0 4px rgba(59,130,246,0.4)' }} />}
              {hasCompleted && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#10b981', boxShadow: '0 0 4px rgba(16,185,129,0.4)' }} />}
            </Stack>
          )}

          {/* Count badge */}
          {dayAppts.length > 0 && (
            <Box sx={{
              px: 0.8, py: 0.1, borderRadius: 1,
              bgcolor: isSelected ? 'rgba(59,130,246,0.2)' : subtle(0.05),
            }}>
              <Typography sx={{ fontSize: '0.6rem', color: isSelected ? 'primary.main' : 'text.secondary', fontWeight: 700 }}>
                {dayAppts.length} appt{dayAppts.length > 1 ? 's' : ''}
              </Typography>
            </Box>
          )}
        </Box>
      );
    }

    return (
      <Box sx={{ ...glassCard, p: 3 }}>
        {/* Calendar Header */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <IconButton
            size="small"
            onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else setCalMonth(calMonth - 1); setSelectedCalDay(null); }}
            sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
            <ChevronLeft size={18} />
          </IconButton>
          <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
            {MONTH_NAMES[calMonth]} {calYear}
          </Typography>
          <IconButton
            size="small"
            onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else setCalMonth(calMonth + 1); setSelectedCalDay(null); }}
            sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
            <ChevronRight size={18} />
          </IconButton>
        </Stack>

        {/* Weekday headers — CSS Grid */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 1,
          mb: 1,
        }}>
          {WEEKDAYS.map(w => (
            <Typography key={w} align="center" variant="caption" sx={{
              fontWeight: 700, color: 'text.secondary', fontSize: '0.7rem',
              textTransform: 'uppercase', letterSpacing: 0.5, py: 0.5,
            }}>
              {w}
            </Typography>
          ))}
        </Box>

        {/* Day cells — CSS Grid */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 1,
        }}>
          {dayCells}
        </Box>

        {/* Legend */}
        <Stack direction="row" spacing={3} justifyContent="center" sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${subtle(0.04)}` }}>
          {[
            { color: '#f59e0b', label: 'Pending' },
            { color: '#3b82f6', label: 'Approved' },
            { color: '#10b981', label: 'Completed' },
          ].map(l => (
            <Stack key={l.label} direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: l.color }} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', fontWeight: 500 }}>{l.label}</Typography>
            </Stack>
          ))}
        </Stack>

        {/* Selected day detail */}
        {selectedCalDay && calendarData[selectedCalDay] && (
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 2, borderColor: subtle(0.06) }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2, color: 'text.primary' }}>
              📅 {MONTH_NAMES[calMonth]} {selectedCalDay} — {calendarData[selectedCalDay].length} Appointment{calendarData[selectedCalDay].length > 1 ? 's' : ''}
            </Typography>
            <Stack spacing={1.5}>
              {calendarData[selectedCalDay].map(apt => {
                const sc = getStatusConfig(apt.status);
                return (
                  <Box key={apt.id} onClick={() => { setSelectedAppointment(apt); setDetailOpen(true); }}
                    sx={{
                      p: 2, borderRadius: 2.5, bgcolor: subtle(0.02),
                      border: `1px solid ${subtle(0.05)}`,
                      cursor: 'pointer', transition: 'all 0.2s',
                      '&:hover': { bgcolor: subtle(0.05), transform: 'translateX(4px)', borderColor: `${sc.color}30` },
                    }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Avatar sx={{ width: 36, height: 36, bgcolor: `${sc.color}15`, color: sc.color, fontWeight: 800, fontSize: '0.75rem' }}>
                          {apt.patient_first_name?.[0]}{apt.patient_last_name?.[0]}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                            {apt.patient_first_name} {apt.patient_last_name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                            Dr. {apt.doctor_first_name} {apt.doctor_last_name}
                            {apt.reason_for_visit ? ` · ${apt.reason_for_visit}` : ''}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Chip label={sc.label} size="small" sx={{
                          bgcolor: sc.bg, color: sc.color, fontWeight: 700,
                          fontSize: '0.65rem', height: 24,
                          border: `1px solid ${sc.color}20`,
                        }} />
                        <ArrowRight size={14} color={isDark ? '#64748b' : '#94a3b8'} />
                      </Stack>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        )}
      </Box>
    );
  };

  // ─── RENDER ────────────────────────────────────────────────────────
  return (
    <Box component="div" className="animate-fade-in">
      {/* ─── HEADER ────────────────────────────────────────────── */}
      <Box sx={{ ...glassCard, p: 3.5, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5, color: 'text.primary', lineHeight: 1.1, mb: 0.5 }}>
              Appointment Management
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              Approve, schedule, and manage all clinic bookings
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Button
              variant="contained"
              startIcon={<Plus size={18} />}
              onClick={() => setIsAddModalOpen(true)}
              sx={{
                borderRadius: 2.5, px: 3, py: 1, fontWeight: 700,
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                textTransform: 'none'
              }}>
              Create Appointment
            </Button>
            <Box sx={{
              px: 2, py: 1, borderRadius: 2, bgcolor: subtle(0.03),
              border: `1px solid ${subtle(0.06)}`, display: 'flex', alignItems: 'center', gap: 1,
            }}>
              <Calendar size={14} color={isDark ? '#94a3b8' : '#64748b'} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </Typography>
            </Box>
            <Tooltip title="Refresh">
              <IconButton onClick={fetchAppointments} sx={{ bgcolor: subtle(0.03), border: `1px solid ${subtle(0.06)}` }}>
                <RefreshCcw size={16} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      {/* ─── STAT CARDS ────────────────────────────────────────── */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, overflowX: 'auto', pb: 0.5 }}>
        <StatCard label="Total" count={stats.total} color={isDark ? '#e2e8f0' : '#334155'} bg={subtle(0.04)} icon={<Users size={18} />}
          active={statusFilter === 'ALL'} onClick={() => setStatusFilter('ALL')} />
        <StatCard label="Pending" count={stats.PENDING} color="#f59e0b" bg="rgba(245,158,11,0.08)" icon={<Clock size={18} />}
          active={statusFilter === 'PENDING'} onClick={() => setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING')} />
        <StatCard label="Approved" count={stats.APPROVED} color="#3b82f6" bg="rgba(59,130,246,0.08)" icon={<CheckCircle size={18} />}
          active={statusFilter === 'APPROVED'} onClick={() => setStatusFilter(statusFilter === 'APPROVED' ? 'ALL' : 'APPROVED')} />
        <StatCard label="Completed" count={stats.COMPLETED} color="#10b981" bg="rgba(16,185,129,0.08)" icon={<UserCheck size={18} />}
          active={statusFilter === 'COMPLETED'} onClick={() => setStatusFilter(statusFilter === 'COMPLETED' ? 'ALL' : 'COMPLETED')} />
        <StatCard label="Cancelled" count={stats.CANCELLED} color="#ef4444" bg="rgba(239,68,68,0.08)" icon={<XCircle size={18} />}
          active={statusFilter === 'CANCELLED'} onClick={() => setStatusFilter(statusFilter === 'CANCELLED' ? 'ALL' : 'CANCELLED')} />
      </Stack>

      {/* ─── FILTERS & CONTROLS ────────────────────────────────── */}
      <Box sx={{ ...glassCard, p: 2.5, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <TextField
            size="small" fullWidth placeholder="Search patients..."
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search size={16} color="#64748b" /></InputAdornment>,
            }}
            sx={{ maxWidth: 320, '& .MuiOutlinedInput-root': { borderRadius: 2.5, bgcolor: subtle(0.02) } }}
          />

          <Box sx={{ flex: 1 }} />

          {/* View Mode Toggle */}
          <Stack direction="row" sx={{
            bgcolor: subtle(0.03), borderRadius: 2.5, p: 0.4,
            border: `1px solid ${subtle(0.06)}`,
          }}>
            <Tooltip title="Card View">
              <IconButton size="small" onClick={() => setViewMode('cards')}
                sx={{
                  borderRadius: 2, px: 1.5,
                  bgcolor: viewMode === 'cards' ? (isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.1)') : 'transparent',
                  color: viewMode === 'cards' ? 'primary.main' : 'text.secondary',
                }}>
                <LayoutGrid size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Calendar View">
              <IconButton size="small" onClick={() => setViewMode('calendar')}
                sx={{
                  borderRadius: 2, px: 1.5,
                  bgcolor: viewMode === 'calendar' ? (isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.1)') : 'transparent',
                  color: viewMode === 'calendar' ? 'primary.main' : 'text.secondary',
                }}>
                <CalendarDays size={16} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      {/* ─── CONTENT ───────────────────────────────────────────── */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
          <CircularProgress size={40} />
        </Box>
      ) : viewMode === 'calendar' ? (
        renderCalendar()
      ) : filtered.length === 0 ? (
        <Box sx={{ ...glassCard, p: 8, textAlign: 'center' }}>
          <Calendar size={48} color={isDark ? '#475569' : '#94a3b8'} style={{ marginBottom: 16 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary', mb: 1 }}>No Appointments Found</Typography>
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>Try adjusting your filters or search query.</Typography>
        </Box>
      ) : (
        <Grid container spacing={2.5}>
          {filtered.map(apt => (
            <Grid xs={12} sm={6} lg={4} key={apt.id}>
              <AppointmentCard apt={apt} />
            </Grid>
          ))}
        </Grid>
      )}

      {/* ─── DETAIL MODAL ──────────────────────────────────────── */}
      <Dialog
        open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{
          sx: { bgcolor: isDark ? '#1e293b' : '#ffffff', borderRadius: 4, backgroundImage: 'none' }
        }}>
        {selectedAppointment && (() => {
          const apt = selectedAppointment;
          const sc = getStatusConfig(apt.status);
          const isUpper = apt.status?.toUpperCase();
          return (
            <>
              {/* Color bar */}
              <Box sx={{ height: 4, bgcolor: sc.color }} />

              <DialogTitle sx={{ pb: 1 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: -0.3 }}>Appointment Details</Typography>
                  <Chip
                    icon={<Box sx={{ display: 'flex', color: sc.color }}>{sc.icon}</Box>}
                    label={sc.label} size="small"
                    sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, '& .MuiChip-icon': { ml: 0.5 } }}
                  />
                </Stack>
              </DialogTitle>

              <DialogContent>
                {/* Patient Info */}
                <Box sx={{ p: 2.5, mb: 2, borderRadius: 3, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}` }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ width: 52, height: 52, fontWeight: 800, bgcolor: `${sc.color}15`, color: sc.color }}>
                      {apt.patient_first_name?.[0]}{apt.patient_last_name?.[0]}
                    </Avatar>
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: 800 }}>{apt.patient_first_name} {apt.patient_middle_name || ''} {apt.patient_last_name}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Patient</Typography>
                    </Box>
                  </Stack>
                  <Stack spacing={1}>
                    {(apt.patient_email || apt.patient_email_direct) && (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Mail size={13} color="#64748b" />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{apt.patient_email || apt.patient_email_direct}</Typography>
                      </Stack>
                    )}
                    {apt.patient_phone && (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Phone size={13} color="#64748b" />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{apt.patient_phone}</Typography>
                      </Stack>
                    )}
                    {apt.patient_address && (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <MapPin size={13} color="#64748b" />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{apt.patient_address}</Typography>
                      </Stack>
                    )}
                    {apt.patient_gender && (
                      <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                        {apt.patient_gender}{apt.patient_date_of_birth ? ` · DOB: ${apt.patient_date_of_birth}` : ''}
                      </Typography>
                    )}
                  </Stack>
                </Box>

                {/* Doctor + Schedule */}
                <Stack spacing={2} sx={{ mb: 2 }}>
                  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}` }}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'rgba(59,130,246,0.08)' }}>
                        <Stethoscope size={16} color="#3b82f6" />
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>Dr. {apt.doctor_first_name} {apt.doctor_last_name}</Typography>
                        {apt.doctor_specialization && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{apt.doctor_specialization}</Typography>}
                      </Box>
                    </Stack>
                  </Box>

                  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}` }}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'rgba(139,92,246,0.08)' }}>
                        <Calendar size={16} color="#8b5cf6" />
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Scheduled Date</Typography>
                      </Box>
                    </Stack>
                  </Box>
                </Stack>

                {/* Reason */}
                {apt.reason_for_visit && (
                  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}` }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.6rem', letterSpacing: 0.8, display: 'block', mb: 0.5 }}>
                      Reason for Visit
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.primary' }}>{apt.reason_for_visit}</Typography>
                  </Box>
                )}
              </DialogContent>

              <DialogActions sx={{ p: 3, pt: 1, gap: 1 }}>
                <Button onClick={() => setDetailOpen(false)} sx={{ color: 'text.secondary', fontWeight: 600 }}>Close</Button>
                {isUpper === 'PENDING' && (
                  <>
                    <Button variant="outlined" onClick={() => handleAction(apt, 'cancel')}
                      sx={{ borderColor: '#ef4444', color: '#ef4444', fontWeight: 700, borderRadius: 2, '&:hover': { bgcolor: 'rgba(239,68,68,0.08)' } }}>
                      Decline
                    </Button>
                    <Button variant="contained" onClick={() => handleAction(apt, 'approve')} disabled={isActioning}
                      sx={{ fontWeight: 700, borderRadius: 2, background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}>
                      {isActioning ? 'Approving...' : 'Approve'}
                    </Button>
                  </>
                )}
                {isUpper === 'APPROVED' && (
                  <Button variant="outlined" onClick={() => handleAction(apt, 'cancel')}
                    sx={{ borderColor: subtle(0.15), color: 'text.secondary', fontWeight: 700, borderRadius: 2 }}>
                    Cancel Appointment
                  </Button>
                )}
              </DialogActions>
            </>
          );
        })()}
      </Dialog>

      {/* ─── CANCEL / DECLINE MODAL ───────────────────────────── */}
      <Dialog
        open={actionType === 'cancel'} onClose={() => { setActionType(null); setCancelReason(''); }}
        maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: isDark ? '#1e293b' : '#ffffff', borderRadius: 4, backgroundImage: 'none' } }}>
        <Box sx={{ height: 4, bgcolor: '#ef4444' }} />
        <DialogTitle sx={{ fontWeight: 800 }}>Cancel Appointment</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Please provide a reason for cancelling this appointment. The patient will be notified.
          </Typography>
          <TextField
            autoFocus fullWidth multiline rows={3}
            placeholder="Reason for cancellation..."
            value={cancelReason} onChange={e => setCancelReason(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => { setActionType(null); setCancelReason(''); }} sx={{ color: 'text.secondary', fontWeight: 600 }}>Back</Button>
          <Button variant="contained" onClick={submitAction} disabled={isActioning}
            sx={{ fontWeight: 700, borderRadius: 2, bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}>
            {isActioning ? 'Cancelling...' : 'Confirm Cancel'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── ADD APPOINTMENT MODAL (Shared) ────────────────── */}
      <PatientInfoStepper
        mode="appointment"
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchAppointments}
      />
    </Box>
  );
};
