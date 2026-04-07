import React, { useState, useRef } from 'react';
import {
  Box, Typography, IconButton, Paper, Button, Chip, Tooltip, Dialog,
  DialogContent, DialogActions, DialogTitle, TextField, FormControl,
  Select, MenuItem, Snackbar, Alert as MuiAlert, Avatar
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import dayjs from 'dayjs';

type ExceptionBlock = {
  exception_date: string;
  is_closed?: boolean;
  reason?: string;
};

interface Props {
  exceptions: ExceptionBlock[];
  onChange: (exceptions: ExceptionBlock[]) => void;
  onSave: (exceptions: ExceptionBlock[]) => void;
  doctorId?: string;
  disabled?: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const today = dayjs();

function getMonthGrid(year: number, month: number) {
  const start = dayjs(new Date(year, month, 1));
  const firstDay = start.startOf('month');
  const lastDay = start.endOf('month');
  const weeks: Array<Array<{ date: dayjs.Dayjs | null; key: string }>> = [];
  let cur = firstDay.startOf('week');
  while (cur.isBefore(lastDay.endOf('week'))) {
    const week: Array<{ date: dayjs.Dayjs | null; key: string }> = [];
    for (let i = 0; i < 7; ++i) {
      week.push({ date: cur.isBefore(firstDay) || cur.isAfter(lastDay) ? null : cur, key: cur.format('YYYY-MM-DD') });
      cur = cur.add(1, 'day');
    }
    weeks.push(week);
  }
  return weeks;
}

function exceptionsFingerprint(excs: ExceptionBlock[]): string {
  return excs
    .map(x => {
      const d = dayjs(x.exception_date);
      const key = d.isValid() ? d.format('YYYY-MM-DD') : String(x.exception_date).slice(0, 10);
      return `${key}|${x.is_closed ?? ''}|${x.reason ?? ''}`;
    })
    .sort()
    .join(';;');
}

const premiumInputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '14px',
    bgcolor: 'rgba(248, 250, 252, 0.8)',
    transition: 'all 0.25s',
    '&:hover': {
      bgcolor: '#fff',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#93c5fd' }
    },
    '&.Mui-focused': {
      bgcolor: '#fff',
      boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.12)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#3b82f6', borderWidth: '2px' }
    }
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
};

const DoctorExceptionsCalendar: React.FC<Props> = ({ exceptions, onChange, onSave, doctorId, disabled }) => {
  const [viewMonth, setViewMonth] = useState(today.month());
  const [viewYear, setViewYear] = useState(today.year());
  const [selecting, setSelecting] = useState<null | { dateList: string[] }>();
  const [modal, setModal] = useState<{ dates: string[], existing?: boolean, reason?: string } | null>(null);
  const [localExceptions, setLocalExceptions] = useState<ExceptionBlock[]>(exceptions);
  const [savedToast, setSavedToast] = useState(false);
  const prevDoctorIdRef = useRef(doctorId);

  const handlePrevMonth = () => {
    let m = viewMonth - 1, y = viewYear;
    if (m < 0) { m = 11; y -= 1; } setViewMonth(m); setViewYear(y);
  };
  const handleNextMonth = () => {
    let m = viewMonth + 1, y = viewYear;
    if (m > 11) { m = 0; y += 1; } setViewMonth(m); setViewYear(y);
  };
  const grid = getMonthGrid(viewYear, viewMonth);

  const excMap = React.useMemo(() => {
    const entries: Array<[string, ExceptionBlock]> = localExceptions.map((x) => {
      const d = dayjs(x.exception_date);
      const key = d.isValid() ? d.format('YYYY-MM-DD') : String(x.exception_date).slice(0, 10);
      return [key, x];
    });
    return Object.fromEntries(entries);
  }, [localExceptions]);

  // Count exceptions for this month
  const monthExceptionCount = React.useMemo(() => {
    return localExceptions.filter(e => {
      const d = dayjs(e.exception_date);
      return d.month() === viewMonth && d.year() === viewYear;
    }).length;
  }, [localExceptions, viewMonth, viewYear]);

  React.useEffect(() => {
    const doctorChanged = prevDoctorIdRef.current !== doctorId;
    prevDoctorIdRef.current = doctorId;
    const normalized = (exceptions || []).map(x => ({
      ...x,
      exception_date: dayjs(x.exception_date).isValid() ? dayjs(x.exception_date).format('YYYY-MM-DD') : String(x.exception_date).slice(0, 10)
    }));
    if (doctorChanged) { setLocalExceptions(normalized); return; }
    const incomingFp = exceptionsFingerprint(normalized);
    const localFp = exceptionsFingerprint(localExceptions);
    if (incomingFp !== localFp) { setLocalExceptions(normalized); }
  }, [exceptions, doctorId]);

  function isPastDate(date: dayjs.Dayjs | null) {
    if (!date) return false;
    return date.isBefore(today, 'day');
  }

  function handleDayDown(date: dayjs.Dayjs | null) {
    if (!date || disabled || isPastDate(date)) return;
    setSelecting({ dateList: [date.format('YYYY-MM-DD')] });
  }
  function handleDayEnter(date: dayjs.Dayjs | null) {
    if (!date || !selecting || disabled || isPastDate(date)) return;
    const anchor = dayjs(selecting.dateList[0]);
    const start = anchor.isBefore(date) ? anchor : date;
    const end = anchor.isBefore(date) ? date : anchor;
    const days = end.diff(start, 'day');
    const range = Array.from({ length: days + 1 }).map((_, i) => start.add(i, 'day'))
      .filter(d => d.year() === viewYear && d.month() === viewMonth && !isPastDate(d))
      .map(d => d.format('YYYY-MM-DD'));
    setSelecting({ dateList: range });
  }
  function handleDayUp(date: dayjs.Dayjs | null) {
    if (!date || !selecting || disabled || isPastDate(date)) return;
    setModal({ dates: selecting.dateList });
    setSelecting(null);
  }
  function handleDayClick(date: dayjs.Dayjs | null) {
    if (!date || disabled || isPastDate(date)) return;
    const key = date.format('YYYY-MM-DD');
    const existing = !!excMap[key];
    setModal({ dates: [key], existing, reason: excMap[key]?.reason });
  }

  const handleRemoveExceptions = async () => {
    if (!modal) return;
    const updated = localExceptions.filter(x => !modal.dates.includes(dayjs(x.exception_date).format('YYYY-MM-DD')));
    setLocalExceptions(updated);
    onChange(updated);
    setModal(null);
    await onSave(updated);
    setSavedToast(true);
  };

  const handleSaveExceptions = async (reason: string) => {
    if (!modal) return;
    const updated = [
      ...localExceptions.filter(x => !modal.dates.includes(dayjs(x.exception_date).format('YYYY-MM-DD'))),
      ...modal.dates.map(d => ({ exception_date: d, is_closed: true, reason }))
    ];
    setLocalExceptions(updated);
    onChange(updated);
    setModal(null);
    await onSave(updated);
    setSavedToast(true);
  };

  const modalHasExisting = !!modal?.dates.some(d => !!excMap[d]);

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '28px',
        border: '1px solid rgba(226, 232, 240, 0.6)',
        background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.9) 100%)',
        backdropFilter: 'blur(20px)',
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0,0,0,0.04)',
      }}
    >
      {/* ─── Exception Dialog ─── */}
      <Dialog
        open={!!modal}
        onClose={() => setModal(null)}
        PaperProps={{
          sx: {
            borderRadius: '28px',
            boxShadow: '0 24px 64px rgba(0,0,0,0.15)',
            border: '1px solid rgba(255,255,255,0.3)',
            backdropFilter: 'blur(24px)',
            background: 'rgba(255,255,255,0.97)',
            minWidth: 420,
            overflow: 'hidden'
          }
        }}
      >
        {/* Top color strip */}
        <Box sx={{ height: 4, background: modalHasExisting ? 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)' : 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)' }} />

        <DialogTitle sx={{ fontWeight: 800, fontSize: '1.3rem', color: '#0f172a', pt: 3.5, pb: 1 }}>
          {modalHasExisting ? 'Manage Exception' : 'Mark as Closed'}
        </DialogTitle>
        <DialogContent sx={{ px: 3.5 }}>
          {/* Selected dates display */}
          <Box sx={{
            mb: 3, p: 2.5,
            bgcolor: '#f8fafc',
            borderRadius: '16px',
            border: '1px solid #e2e8f0'
          }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.68rem', display: 'block', mb: 1 }}>
              Selected Dates
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {modal?.dates.map(d => (
                <Chip
                  key={d}
                  label={dayjs(d).format('MMM DD, YYYY')}
                  size="small"
                  sx={{
                    fontWeight: 700,
                    borderRadius: '10px',
                    bgcolor: excMap[d] ? '#fee2e2' : '#dbeafe',
                    color: excMap[d] ? '#dc2626' : '#2563eb',
                    border: `1px solid ${excMap[d] ? '#fecaca' : '#bfdbfe'}`,
                    fontSize: '0.78rem'
                  }}
                />
              ))}
            </Box>
          </Box>

          {/* Reason input */}
          <TextField
            autoFocus
            label="Reason for Closure"
            placeholder="e.g. Vacation, Holiday, Personal Leave"
            fullWidth
            variant="outlined"
            defaultValue={modal?.reason || ''}
            onChange={(e) => { if (modal) modal.reason = e.target.value; }}
            sx={premiumInputSx}
          />
          <Typography variant="caption" sx={{ mt: 1.5, display: 'block', color: '#94a3b8', fontStyle: 'italic' }}>
            * Appointments will be blocked for the selected dates.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3.5, pb: 3.5, pt: 1, gap: 1.5 }}>
          <Button
            onClick={() => setModal(null)}
            sx={{ fontWeight: 700, color: '#64748b', textTransform: 'none', borderRadius: '14px' }}
          >
            Cancel
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          {modalHasExisting && (
            <Button
              variant="outlined"
              color="error"
              onClick={handleRemoveExceptions}
              startIcon={<DeleteOutlineRoundedIcon />}
              sx={{
                borderRadius: '14px', fontWeight: 700, textTransform: 'none',
                border: '2px solid', px: 2.5,
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-1px)' }
              }}
            >
              Remove
            </Button>
          )}
          <Button
            variant="contained"
            onClick={() => handleSaveExceptions(modal?.reason || '')}
            startIcon={<SaveRoundedIcon />}
            sx={{
              borderRadius: '14px', fontWeight: 700, textTransform: 'none',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 6px 20px rgba(59, 130, 246, 0.3)',
              px: 3,
              transition: 'all 0.25s',
              '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 10px 28px rgba(59, 130, 246, 0.4)' }
            }}
          >
            {modalHasExisting ? 'Update' : 'Save Exception'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── Calendar Header ─── */}
      <Box sx={{ p: { xs: 3, md: 4 }, pb: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{
              p: 1.5, borderRadius: '16px',
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              color: '#fff', display: 'flex',
              boxShadow: '0 6px 20px rgba(239, 68, 68, 0.3)'
            }}>
              <EventBusyRoundedIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                Exception Calendar
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                {monthExceptionCount > 0
                  ? `${monthExceptionCount} exception${monthExceptionCount > 1 ? 's' : ''} this month`
                  : 'Click or drag dates to add closures'}
              </Typography>
            </Box>
          </Box>

          {/* Month/Year Navigator */}
          <Box sx={{
            display: 'flex', alignItems: 'center',
            bgcolor: 'rgba(255,255,255,0.9)',
            borderRadius: '16px',
            p: 0.8,
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}>
            <IconButton onClick={handlePrevMonth} size="small" disabled={disabled} sx={{ borderRadius: '10px', '&:hover': { bgcolor: '#f1f5f9' } }}>
              <ChevronLeftIcon />
            </IconButton>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <Select
                value={viewMonth}
                onChange={(e: any) => setViewMonth(Number(e.target.value))}
                variant="standard"
                disableUnderline
                sx={{
                  fontWeight: 700, color: '#1e293b', textAlign: 'center',
                  '& .MuiSelect-select': { py: 0.5, px: 2 }
                }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <MenuItem key={i} value={i} sx={{ fontWeight: 600 }}>{dayjs().month(i).format('MMMM')}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 75 }}>
              <Select
                value={viewYear}
                onChange={(e: any) => setViewYear(Number(e.target.value))}
                variant="standard"
                disableUnderline
                sx={{
                  fontWeight: 700, color: '#1e293b',
                  '& .MuiSelect-select': { py: 0.5, px: 1.5 }
                }}
              >
                {Array.from({ length: 7 }).map((_, i) => {
                  const y = today.year() - 3 + i;
                  return <MenuItem key={y} value={y} sx={{ fontWeight: 600 }}>{y}</MenuItem>;
                })}
              </Select>
            </FormControl>
            <IconButton onClick={handleNextMonth} size="small" disabled={disabled} sx={{ borderRadius: '10px', '&:hover': { bgcolor: '#f1f5f9' } }}>
              <ChevronRightIcon />
            </IconButton>
          </Box>
        </Box>
      </Box>

      {/* ─── Calendar Grid ─── */}
      <Box sx={{ px: { xs: 3, md: 4 }, pb: 4 }}>
        {/* Weekday Headers */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1.5, mb: 2 }}>
          {WEEKDAYS.map(day => (
            <Box key={day} sx={{
              textAlign: 'center',
              fontWeight: 800,
              color: day === 'Sun' ? '#ef4444' : day === 'Sat' ? '#8b5cf6' : '#94a3b8',
              fontSize: '0.78rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              py: 1
            }}>{day}</Box>
          ))}
        </Box>

        {/* Date Cells */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1.5 }}>
          {grid.map((week, wi) => week.map(({ date, key }, di) => {
            const exc = date && excMap[date.format('YYYY-MM-DD')];
            const isToday = date && date.isSame(today, 'date');
            const past = isPastDate(date);
            const isSelecting = selecting?.dateList.includes(key);
            const isSunday = date && date.day() === 0;
            const isSaturday = date && date.day() === 6;

            return (
              <Tooltip key={key} title={past ? 'Past date' : (exc?.reason || (exc ? 'Closed' : ''))} arrow disableInteractive>
                <Paper
                  variant="outlined"
                  onClick={() => handleDayClick(date)}
                  onMouseDown={e => (e.button === 0 && handleDayDown(date))}
                  onMouseEnter={e => (e.buttons === 1 && handleDayEnter(date))}
                  onMouseUp={e => (e.button === 0 && handleDayUp(date))}
                  sx={{
                    minHeight: 84,
                    bgcolor: date
                      ? past
                        ? 'rgba(248, 250, 252, 0.5)'
                        : exc
                          ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)'
                          : isSelecting
                            ? 'rgba(59, 130, 246, 0.08)'
                            : 'rgba(255,255,255,0.7)'
                      : 'transparent',
                    background: date
                      ? exc && !past
                        ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)'
                        : undefined
                      : undefined,
                    opacity: date ? (past ? 0.45 : 1) : 0,
                    borderRadius: '16px',
                    border: isToday
                      ? '2px solid #3b82f6'
                      : isSelecting
                        ? '2px solid rgba(59, 130, 246, 0.5)'
                        : exc && !past
                          ? '1px solid #fca5a5'
                          : '1px solid rgba(226, 232, 240, 0.6)',
                    p: 1.5,
                    cursor: disabled || !date || past ? 'default' : 'pointer',
                    pointerEvents: !date ? 'none' : 'auto',
                    boxShadow: exc && !past
                      ? '0 4px 16px rgba(239, 68, 68, 0.08)'
                      : isToday
                        ? '0 4px 16px rgba(59, 130, 246, 0.12)'
                        : 'none',
                    position: 'relative',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    overflow: 'hidden',
                    '&:hover': date && !disabled && !past ? {
                      transform: 'translateY(-3px)',
                      boxShadow: exc
                        ? '0 8px 24px rgba(239, 68, 68, 0.12)'
                        : '0 8px 24px rgba(0,0,0,0.06)',
                      borderColor: exc ? '#f87171' : '#93c5fd',
                      bgcolor: exc ? '#fef2f2' : '#f0f9ff'
                    } : {}
                  }}
                >
                  {/* Today indicator dot */}
                  {isToday && (
                    <Box sx={{
                      position: 'absolute', top: 6, right: 6,
                      width: 7, height: 7, borderRadius: '50%',
                      bgcolor: '#3b82f6',
                      boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                    }} />
                  )}

                  <Typography sx={{
                    textAlign: 'center',
                    fontWeight: isToday ? 900 : 700,
                    fontSize: 15,
                    color: past ? '#cbd5e1' : (isSunday ? '#ef4444' : isSaturday ? '#8b5cf6' : '#334155'),
                    mb: 0.5
                  }}>
                    {date ? date.date() : ''}
                  </Typography>

                  {exc && (
                    <Chip
                      icon={<BlockRoundedIcon sx={{ fontSize: 12 }} />}
                      label={exc.reason || 'CLOSED'}
                      size="small"
                      sx={{
                        width: '100%',
                        fontSize: '0.6rem',
                        fontWeight: 800,
                        borderRadius: '8px',
                        height: 22,
                        bgcolor: past ? '#f1f5f9' : '#fee2e2',
                        color: past ? '#94a3b8' : '#dc2626',
                        border: past ? '1px solid #e2e8f0' : '1px solid #fecaca',
                        '& .MuiChip-icon': { color: past ? '#94a3b8' : '#ef4444' }
                      }}
                    />
                  )}

                  {/* Selection overlay */}
                  {isSelecting && (
                    <Box sx={{
                      position: 'absolute', inset: 0,
                      bgcolor: 'rgba(59, 130, 246, 0.12)',
                      borderRadius: 'inherit',
                      border: '2px solid rgba(59, 130, 246, 0.3)'
                    }} />
                  )}
                </Paper>
              </Tooltip>
            );
          }))}
        </Box>

        {/* Legend */}
        <Box sx={{ mt: 3, display: 'flex', gap: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
          {[
            { color: '#3b82f6', label: 'Today', border: true },
            { color: '#ef4444', label: 'Closed', bg: '#fee2e2' },
            { color: '#94a3b8', label: 'Past', bg: '#f1f5f9' },
          ].map((item, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{
                width: 14, height: 14, borderRadius: '4px',
                bgcolor: item.bg || 'transparent',
                border: item.border ? `2px solid ${item.color}` : `1px solid ${item.color}40`,
                ...(item.bg ? { bgcolor: item.bg } : {})
              }} />
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, fontSize: '0.75rem' }}>
                {item.label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* ─── Toast ─── */}
      <Snackbar open={savedToast} autoHideDuration={3000} onClose={() => setSavedToast(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <MuiAlert onClose={() => setSavedToast(false)} severity="success" elevation={6} variant="filled" sx={{ borderRadius: '14px', fontWeight: 700 }}>
          Exception changes saved successfully
        </MuiAlert>
      </Snackbar>
    </Paper>
  );
};

export default DoctorExceptionsCalendar;
