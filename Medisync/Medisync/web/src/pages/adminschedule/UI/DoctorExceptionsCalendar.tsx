import React, { useState, useRef } from 'react';
import { Box, Typography, IconButton, Paper, Button, Chip, Tooltip, Dialog, DialogContent, DialogActions, DialogTitle, TextField, FormControl, Select, MenuItem, InputLabel, Snackbar, Alert as MuiAlert } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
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
  // month: 0-indexed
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

/** Build a stable fingerprint string from an exceptions array for comparison */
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

const DoctorExceptionsCalendar: React.FC<Props> = ({ exceptions, onChange, onSave, doctorId, disabled }) => {
  const [viewMonth, setViewMonth] = useState(today.month());
  const [viewYear, setViewYear] = useState(today.year());
  const [selecting, setSelecting] = useState<null | { dateList: string[] }>();
  const [modal, setModal] = useState<{ dates: string[], existing?: boolean, reason?: string } | null>(null);
  const [localExceptions, setLocalExceptions] = useState<ExceptionBlock[]>(exceptions);
  const [savedToast, setSavedToast] = useState(false);

  // Track the last doctor id to detect actual doctor switches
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
  // simplify: map exceptions by normalized date (YYYY-MM-DD) for fast lookup
  const excMap = React.useMemo(() => {
    const entries: Array<[string, ExceptionBlock]> = localExceptions.map((x) => {
      const d = dayjs(x.exception_date);
      const key = d.isValid() ? d.format('YYYY-MM-DD') : String(x.exception_date).slice(0, 10);
      return [key, x];
    });
    return Object.fromEntries(entries);
  }, [localExceptions]);

  // Keep local in sync if props change, but skip redundant updates to prevent flicker
  React.useEffect(() => {
    const doctorChanged = prevDoctorIdRef.current !== doctorId;
    prevDoctorIdRef.current = doctorId;

    // Normalize incoming exceptions
    const normalized = (exceptions || []).map(x => ({
      ...x,
      exception_date: dayjs(x.exception_date).isValid() ? dayjs(x.exception_date).format('YYYY-MM-DD') : String(x.exception_date).slice(0, 10)
    }));

    // If doctor changed, always sync
    if (doctorChanged) {
      setLocalExceptions(normalized);
      return;
    }

    // Otherwise only sync if the data actually differs (prevents flicker after saves)
    const incomingFp = exceptionsFingerprint(normalized);
    const localFp = exceptionsFingerprint(localExceptions);
    if (incomingFp !== localFp) {
      setLocalExceptions(normalized);
    }
  }, [exceptions, doctorId]);

  // Helper: check if a date is in the past (before today)
  function isPastDate(date: dayjs.Dayjs | null) {
    if (!date) return false;
    return date.isBefore(today, 'day');
  }

  // Select logic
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
    // Modal for all selected
    setModal({ dates: selecting.dateList });
    setSelecting(null);
  }
  // Single click/unclick = treat as range of 1
  function handleDayClick(date: dayjs.Dayjs | null) {
    if (!date || disabled || isPastDate(date)) return;
    const key = date.format('YYYY-MM-DD');
    const existing = !!excMap[key];
    setModal({ dates: [key], existing, reason: excMap[key]?.reason });
  }

  // UI for modal/exception add
  const handleRemoveExceptions = async () => {
    if (!modal) return;
    const updated = localExceptions.filter(x => !modal.dates.includes(dayjs(x.exception_date).format('YYYY-MM-DD')));
    setLocalExceptions(updated);
    onChange(updated);
    setModal(null); // Close immediately for seamless feel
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
    setModal(null); // Close immediately
    await onSave(updated);
    setSavedToast(true);
  };

  const modalHasExisting = !!modal?.dates.some(d => !!excMap[d]);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 4,
        borderRadius: '24px',
        border: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'rgba(255, 255, 255, 0.6)',
        backdropFilter: 'blur(10px)',
        overflow: 'hidden'
      }}
    >
      {/* Modal / Dialog for adding/editing exceptions */}
      <Dialog 
        open={!!modal} 
        onClose={() => setModal(null)}
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {modalHasExisting ? 'Edit/Remove Exceptions' : 'Mark as Exception'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Selected: {modal?.dates.join(', ')}
          </Typography>
          <TextField 
            autoFocus
            label="Reason (optional)" 
            fullWidth 
            defaultValue={modal?.reason || ''} 
            onChange={(e) => {
              if (modal) modal.reason = e.target.value;
            }}
            sx={{ mt: 2 }} 
          />
          <Typography fontSize={12} color="text.secondary" mt={2}>
            This will mark the selected dates as closed for appointments.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button color="error" onClick={handleRemoveExceptions}>
            Remove Selected
          </Button>
          <Button onClick={() => setModal(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => handleSaveExceptions(modal?.reason || '')}
            sx={{ borderRadius: '8px', fontWeight: 600 }}
          >
            Save Exception
          </Button>
        </DialogActions>
      </Dialog>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', letterSpacing: '-0.01em' }}>
            Calendar View
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'white', borderRadius: '12px', p: 0.5, border: '1px solid #e2e8f0' }}>
            <IconButton onClick={handlePrevMonth} size="small" disabled={disabled} sx={{ borderRadius: '8px' }}><ChevronLeftIcon /></IconButton>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <Select
                value={viewMonth}
                onChange={(e: any) => setViewMonth(Number(e.target.value))}
                variant="standard"
                disableUnderline
                sx={{
                  fontWeight: 600,
                  color: '#334155',
                  textAlign: 'center',
                  '& .MuiSelect-select': { py: 0.5, px: 2, display: 'flex', justifyContent: 'center' }
                }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <MenuItem key={i} value={i}>{dayjs().month(i).format('MMMM')}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 80 }}>
              <Select
                value={viewYear}
                onChange={(e: any) => setViewYear(Number(e.target.value))}
                variant="standard"
                disableUnderline
                sx={{
                  fontWeight: 600,
                  color: '#334155',
                  '& .MuiSelect-select': { py: 0.5, px: 2 }
                }}
              >
                {Array.from({ length: 7 }).map((_, i) => {
                  const y = today.year() - 3 + i; return <MenuItem key={y} value={y}>{y}</MenuItem>
                })}
              </Select>
            </FormControl>
            <IconButton onClick={handleNextMonth} size="small" disabled={disabled} sx={{ borderRadius: '8px' }}><ChevronRightIcon /></IconButton>
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, mb: 2 }}>
        {WEEKDAYS.map(day => (
          <Box key={day} sx={{
            textAlign: 'center',
            fontWeight: 700,
            color: day === 'Sun' ? '#ef4444' : day === 'Sat' ? '#3b82f6' : '#94a3b8',
            fontSize: '0.85rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>{day}</Box>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1.5 }}>
        {grid.map((week, wi) => week.map(({ date, key }, di) => {
          const exc = date && excMap[date.format('YYYY-MM-DD')];
          const isToday = date && date.isSame(today, 'date');
          const past = isPastDate(date);
          return (
            <Tooltip key={key} title={past ? 'Past date — cannot modify' : (exc?.reason || '')} arrow disableInteractive>
              <Paper
                variant="outlined"
                onClick={() => handleDayClick(date)}
                sx={{
                  minHeight: 80,
                  bgcolor: date
                    ? past
                      ? 'rgba(241, 245, 249, 0.6)'
                      : exc
                        ? '#fef2f2'
                        : 'rgba(255,255,255,0.5)'
                    : 'transparent',
                  opacity: date ? (past ? 0.5 : 1) : 0,
                  borderRadius: '16px',
                  border: isToday ? '2px solid #3b82f6' : exc ? '1px solid #fecaca' : '1px solid rgba(226, 232, 240, 0.8)',
                  p: 1,
                  cursor: disabled || !date || past ? 'not-allowed' : 'pointer',
                  pointerEvents: past ? 'auto' : undefined,
                  boxShadow: (date && exc && !past) ? '0 4px 12px rgba(239, 68, 68, 0.1)' : 'none',
                  position: 'relative',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  '&:hover': {
                    transform: date && !disabled && !past ? 'translateY(-2px)' : 'none',
                    boxShadow: date && !disabled && !past ? '0 8px 20px rgba(0,0,0,0.05)' : 'none',
                    borderColor: date && !disabled && !past && !isToday && !exc ? '#cbd5e1' : undefined
                  }
                }}
                onMouseDown={e => (e.button === 0 && handleDayDown(date))}
                onMouseEnter={e => (e.buttons === 1 && handleDayEnter(date))}
                onMouseUp={e => (e.button === 0 && handleDayUp(date))}
              >
                <Typography sx={{
                  textAlign: 'center',
                  fontWeight: 700,
                  fontSize: 16,
                  color: past
                    ? '#cbd5e1'
                    : (date && (date.day() == 0 ? '#ef4444' : date.day() == 6 ? '#3b82f6' : '#334155')),
                  mb: 0.5
                }}>{date ? date.date() : ''}</Typography>
                {exc && (
                  <Chip
                    label={exc.reason ? exc.reason : 'CLOSED'}
                    size="small"
                    sx={{
                      width: '100%',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      borderRadius: '6px',
                      height: 20,
                      bgcolor: past ? '#f1f5f9' : '#fee2e2',
                      color: past ? '#94a3b8' : '#ef4444'
                    }}
                  />
                )}
                {/* Draw overlay if in select mode */}
                {selecting?.dateList.includes(key) && <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(59, 130, 246, 0.2)', borderRadius: 'inherit' }} />}
              </Paper>
            </Tooltip>
          );
        }))}
      </Box>
      <Snackbar open={savedToast} autoHideDuration={2500} onClose={() => setSavedToast(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <MuiAlert onClose={() => setSavedToast(false)} severity="success" elevation={6} variant="filled" sx={{ borderRadius: '12px' }}>
          Changes saved successfully.
        </MuiAlert>
      </Snackbar>
    </Paper>
  );
};

export default DoctorExceptionsCalendar;
