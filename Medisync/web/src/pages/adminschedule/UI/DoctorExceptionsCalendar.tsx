import React, { useState } from 'react';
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
  const weeks: Array<Array<{ date: dayjs.Dayjs|null; key: string }>> = [];
  let cur = firstDay.startOf('week');
  while (cur.isBefore(lastDay.endOf('week'))) {
    const week: Array<{date: dayjs.Dayjs|null; key: string}> = [];
    for (let i = 0; i < 7; ++i) {
      week.push({ date: cur.isBefore(firstDay)||cur.isAfter(lastDay)?null:cur, key: cur.format('YYYY-MM-DD') });
      cur = cur.add(1, 'day');
    }
    weeks.push(week);
  }
  return weeks;
}

const DoctorExceptionsCalendar: React.FC<Props> = ({ exceptions, onChange, onSave, doctorId, disabled }) => {
  const [viewMonth, setViewMonth] = useState(today.month());
  const [viewYear, setViewYear] = useState(today.year());
  const [selecting, setSelecting] = useState<null|{dateList:string[]}>();
  const [modal, setModal] = useState<{dates: string[], existing?: boolean, reason?: string}|null>(null);
  const [localExceptions, setLocalExceptions] = useState<ExceptionBlock[]>(exceptions);
  const [savedToast, setSavedToast] = useState(false);
  
  const handlePrevMonth = () => {
    let m = viewMonth-1, y = viewYear;
    if(m<0){ m=11; y-=1; } setViewMonth(m); setViewYear(y);
  };
  const handleNextMonth = () => {
    let m = viewMonth+1, y = viewYear;
    if(m>11){ m=0; y+=1; } setViewMonth(m); setViewYear(y);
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

  // keep local in sync if props change
  React.useEffect(() => {
    // Normalize incoming exceptions to ensure proper matching in the calendar
    const normalized = (exceptions || []).map(x => ({
      ...x,
      exception_date: dayjs(x.exception_date).isValid() ? dayjs(x.exception_date).format('YYYY-MM-DD') : String(x.exception_date).slice(0,10)
    }));
    setLocalExceptions(normalized);
  }, [exceptions, doctorId]);

  // Select logic
  function handleDayDown(date: dayjs.Dayjs|null) {
    if (!date || disabled) return;
    setSelecting({ dateList: [date.format('YYYY-MM-DD')] });
  }
  function handleDayEnter(date: dayjs.Dayjs|null) {
    if (!date || !selecting || disabled) return;
    const anchor = dayjs(selecting.dateList[0]);
    const start = anchor.isBefore(date) ? anchor : date;
    const end = anchor.isBefore(date) ? date : anchor;
    const days = end.diff(start, 'day');
    const range = Array.from({length: days+1}).map((_,i)=> start.add(i,'day'))
      .filter(d => d.year()===viewYear && d.month()===viewMonth)
      .map(d => d.format('YYYY-MM-DD'));
    setSelecting({ dateList: range });
  }
  function handleDayUp(date: dayjs.Dayjs|null) {
    if (!date || !selecting || disabled) return;
    // Modal for all selected
    setModal({ dates: selecting.dateList });
    setSelecting(null);
  }
  // Single click/unclick = treat as range of 1
  function handleDayClick(date: dayjs.Dayjs|null) {
    if (!date || disabled) return;
    const key = date.format('YYYY-MM-DD');
    const existing = !!excMap[key];
    setModal({ dates: [key], existing, reason: excMap[key]?.reason });
  }

  // UI for modal/exception add
  function ModalUI() {
    const [reason, setReason] = useState(modal?.reason || '');
    const hasExisting = !!modal?.dates.some(d => !!excMap[d]);
    return (
      <Dialog open onClose={() => setModal(null)}>
        <DialogTitle>{hasExisting ? 'Edit/Remove Exceptions' : 'Mark as Exception'}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>Selected: {modal?.dates.join(', ')}</Typography>
          <TextField label="Reason (optional)" fullWidth value={reason} onChange={e => setReason(e.target.value)} sx={{ mt: 2 }}/>
          <Typography fontSize={13} color="text.secondary" mt={2}>Apply to all selected dates.</Typography>
        </DialogContent>
        <DialogActions>
          <Button color="error" onClick={() => {
            const updated = localExceptions.filter(x => !modal!.dates.includes(dayjs(x.exception_date).format('YYYY-MM-DD')));
            setLocalExceptions(updated);
            onChange(updated);
            setModal(null);
          }}>Remove Selected</Button>
          <Button onClick={() => setModal(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              const updated = [
                ...localExceptions.filter(x => !modal!.dates.includes(dayjs(x.exception_date).format('YYYY-MM-DD'))),
                ...modal!.dates.map(d => ({ exception_date: d, is_closed: true, reason }))
              ];
              setLocalExceptions(updated);
              onChange(updated);
              setModal(null);
            }}
          >Save Exceptions</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Paper elevation={2} sx={{ p: 3, borderRadius: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#334155' }}>
            Calendar View
          </Typography>
          <IconButton onClick={handlePrevMonth} size="small" disabled={disabled}><ChevronLeftIcon /></IconButton>
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Month</InputLabel>
            <Select label="Month" value={viewMonth} onChange={(e:any)=>setViewMonth(Number(e.target.value))}>
              {Array.from({length:12}).map((_,i)=> (
                <MenuItem key={i} value={i}>{dayjs().month(i).format('MMMM')}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel>Year</InputLabel>
            <Select label="Year" value={viewYear} onChange={(e:any)=>setViewYear(Number(e.target.value))}>
              {Array.from({length:7}).map((_,i)=> {
                const y = today.year()-3+i; return <MenuItem key={y} value={y}>{y}</MenuItem>
              })}
            </Select>
          </FormControl>
          <IconButton onClick={handleNextMonth} size="small" disabled={disabled}><ChevronRightIcon /></IconButton>
        </Box>
        <Box>
          <Button
            variant="contained"
            disabled={disabled || !doctorId}
            onClick={async ()=> {
              // Save ALL exceptions (across months). Backend replaces exceptions set.
              await onSave(localExceptions);
              setSavedToast(true);
            }}
          >Save Calendar</Button>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, mb: 1 }}>
        {WEEKDAYS.map(day => (
          <Box key={day} sx={{ textAlign: 'center', fontWeight: 600, color: day==='Sun'? '#ef4444' : day==='Sat'? '#0ea5e9' : '#64748b', pb: 0.5 }}>{day}</Box>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
        {grid.map((week, wi) => week.map(({ date, key }, di) => {
          const exc = date && excMap[date.format('YYYY-MM-DD')];
          const isToday = date && date.isSame(today, 'date');
          return (
            <Tooltip key={key} title={exc?.reason || ''} arrow disableInteractive>
              <Paper
                variant="outlined"
                onClick={() => handleDayClick(date)}
                sx={{
                  minHeight: 62, bgcolor: date ? (exc ? '#fecaca' : '#fff') : 'transparent',
                  opacity: date ? 1 : 0,
                  borderRadius: 2.5,
                  border: isToday ? '2px solid #3b82f6' : '1.5px solid #e2e8f0',
                  p: .5, cursor: disabled||!date ? 'default' : 'pointer',
                  boxShadow: (date&&exc)?3:undefined,
                  position: 'relative',
                  transition: 'border .15s, box-shadow .15s',
                }}
                onMouseDown={e => (e.button===0 && handleDayDown(date))}
                onMouseEnter={e => (e.buttons===1 && handleDayEnter(date))}
                onMouseUp={e => (e.button===0 && handleDayUp(date))}
              >
                <Typography sx={{ textAlign: 'center', fontWeight: 700, fontSize: 17, color: (date && (date.day()==0?'#ef4444':date.day()==6?'#0ea5e9':'#0f172a')) }}>{date ? date.date() : ''}</Typography>
                {exc && (
                  <Chip
                    label={exc.reason ? exc.reason : 'CLOSED'}
                    size="small"
                    color="error"
                    sx={{ mt: .5, width: '100%', fontSize: 11, fontWeight: 'bold', borderRadius: 1 }}
                  />
                )}
                {/* Draw overlay if in select mode */}
                {selecting?.dateList.includes(key) && <Box sx={{position:'absolute',inset:0,bgcolor:'#60a5fa55', borderRadius:'inherit'}} />}
              </Paper>
            </Tooltip>
          );
        }))}
      </Box>
      {modal && <ModalUI />}
      <Snackbar open={savedToast} autoHideDuration={2500} onClose={()=>setSavedToast(false)} anchorOrigin={{ vertical:'bottom', horizontal:'right' }}>
        <MuiAlert onClose={()=>setSavedToast(false)} severity="success" elevation={6} variant="filled">
          Changes saved successfully.
        </MuiAlert>
      </Snackbar>
    </Paper>
  );
};

export default DoctorExceptionsCalendar;
