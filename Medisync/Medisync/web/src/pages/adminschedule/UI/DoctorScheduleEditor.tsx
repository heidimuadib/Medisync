import React, { useState } from 'react';
import {
  Box, Typography, Grid, TextField, Button, FormControl, Select, MenuItem,
  CircularProgress, IconButton, Paper, Collapse, Tabs, Tab, Alert, Dialog,
  DialogTitle, DialogContent, DialogActions, Avatar, Chip, Tooltip
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import LocalHospitalRoundedIcon from '@mui/icons-material/LocalHospitalRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import { Doctor, ScheduleBlock, ExceptionBlock } from '../logic/useScheduleManagement';
import DoctorScheduleBlocksEditor from './DoctorScheduleBlocksEditor';
import DoctorExceptionsCalendar from './DoctorExceptionsCalendar';

interface DoctorPickerProps {
  selectedDoctorId: string;
  doctors: Doctor[];
  doctorsLoading: boolean;
  doctorsError: any;
  handleDoctorChange: (id: string) => void;
}

interface Props {
  doctor: Partial<Doctor>;
  scheduleBlocks: ScheduleBlock[];
  exceptionBlocks: ExceptionBlock[];
  onScheduleUpdate: (type: 'basic' | 'blocks' | 'exceptions', data: any) => void;
  isLoading: boolean;
  isDisabled?: boolean;
  selectDoctorProps?: DoctorPickerProps;
}

// Shared premium input styling
const premiumInputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '14px',
    bgcolor: 'rgba(248, 250, 252, 0.8)',
    backdropFilter: 'blur(8px)',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      bgcolor: '#fff',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#93c5fd' }
    },
    '&.Mui-focused': {
      bgcolor: '#fff',
      boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.12), 0 4px 16px rgba(59, 130, 246, 0.08)',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#3b82f6', borderWidth: '2px' }
    }
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
  '& .MuiInputLabel-root': { fontWeight: 600, color: '#64748b', fontSize: '0.875rem' }
};

const DoctorScheduleEditor: React.FC<Props> = ({
  doctor,
  scheduleBlocks,
  exceptionBlocks,
  onScheduleUpdate,
  isLoading,
  isDisabled = false,
  selectDoctorProps,
}) => {
  const doctorUserId = doctor?.user_id || doctor?.id;
  const disabled = isLoading || isDisabled || !doctorUserId;
  const [basicSchedule, setBasicSchedule] = useState({
    schedule_start_time: doctor?.schedule_start_time || '',
    schedule_end_time: doctor?.schedule_end_time || '',
    days_open: doctor?.days_open || ([] as string[]),
    max_appointments_per_day: (doctor?.max_appointments_per_day as any) || '',
    blackout_dates_input: (doctor?.blackout_dates || []).join(', '),
  });
  const [localScheduleBlocks, setLocalScheduleBlocks] = useState<ScheduleBlock[]>(scheduleBlocks);
  const [localExceptionBlocks, setLocalExceptionBlocks] = useState<ExceptionBlock[]>(exceptionBlocks);
  const [doctorInfoOpen, setDoctorInfoOpen] = useState(true);
  const [tab, setTab] = useState(0);
  const [showRegenerateDialog, setShowRegenerateDialog] = useState(false);
  const [showBasicSettings, setShowBasicSettings] = useState(false);

  const isInitialSetup = localScheduleBlocks.length === 0;

  // Check if schedule blocks have changed from the prop (database state)
  const hasScheduleChanges = React.useMemo(() => {
    if (localScheduleBlocks.length !== scheduleBlocks.length) return true;
    const s1 = [...localScheduleBlocks].sort((a, b) => (a.weekday + a.start_time).localeCompare(b.weekday + b.start_time));
    const s2 = [...scheduleBlocks].sort((a, b) => (a.weekday + a.start_time).localeCompare(b.weekday + b.start_time));
    return s1.some((b, i) =>
      b.weekday !== s2[i].weekday ||
      b.start_time !== s2[i].start_time ||
      b.end_time !== s2[i].end_time ||
      b.capacity_per_block !== s2[i].capacity_per_block
    );
  }, [localScheduleBlocks, scheduleBlocks]);

  React.useEffect(() => {
    setBasicSchedule({
      schedule_start_time: doctor?.schedule_start_time || '',
      schedule_end_time: doctor?.schedule_end_time || '',
      days_open: doctor?.days_open || ([] as string[]),
      max_appointments_per_day: (doctor?.max_appointments_per_day as any) || '',
      blackout_dates_input: (doctor?.blackout_dates || []).join(', '),
    });
  }, [doctor?.id, doctor?.user_id, doctor?.schedule_start_time, doctor?.schedule_end_time, doctor?.days_open, doctor?.max_appointments_per_day, doctor?.blackout_dates]);

  React.useEffect(() => { setLocalScheduleBlocks(scheduleBlocks); }, [scheduleBlocks]);

  React.useEffect(() => {
    setLocalExceptionBlocks(prev => {
      const prevKey = JSON.stringify(prev.map(e => ({ d: e.exception_date, c: e.is_closed, r: e.reason })).sort((a, b) => a.d.localeCompare(b.d)));
      const nextKey = JSON.stringify(exceptionBlocks.map(e => ({ d: e.exception_date, c: e.is_closed, r: e.reason })).sort((a, b) => a.d.localeCompare(b.d)));
      return prevKey === nextKey ? prev : exceptionBlocks;
    });
  }, [exceptionBlocks]);

  const WEEKDAY_OPTIONS = [
    { value: 'MON', label: 'Mon', full: 'Monday' },
    { value: 'TUE', label: 'Tue', full: 'Tuesday' },
    { value: 'WED', label: 'Wed', full: 'Wednesday' },
    { value: 'THU', label: 'Thu', full: 'Thursday' },
    { value: 'FRI', label: 'Fri', full: 'Friday' },
    { value: 'SAT', label: 'Sat', full: 'Saturday' },
    { value: 'SUN', label: 'Sun', full: 'Sunday' },
  ];

  const handleBasicScheduleChange = (field: string) => (e: any) => {
    setBasicSchedule(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleDaysOpenChange = (day: string) => {
    setBasicSchedule(prev => {
      const currentDays = prev.days_open || [];
      if (currentDays.includes(day)) {
        return { ...prev, days_open: currentDays.filter(d => d !== day) };
      } else {
        return { ...prev, days_open: [...currentDays, day] };
      }
    });
  };

  const handleToggleAllDays = () => {
    const allSelected = basicSchedule.days_open.length === WEEKDAY_OPTIONS.length;
    setBasicSchedule(prev => ({
      ...prev,
      days_open: allSelected ? [] : WEEKDAY_OPTIONS.map(d => d.value),
    }));
  };

  const handleBlackoutDatesChange = (e: any) => {
    setBasicSchedule(prev => ({ ...prev, blackout_dates_input: e.target.value }));
  };

  const handleSaveBasicSchedule = async () => {
    if (disabled) return;
    if (localScheduleBlocks.length > 0 && !isInitialSetup) {
      setShowRegenerateDialog(true);
      return;
    }
    await performSaveBasicSchedule();
  };

  const performSaveBasicSchedule = async () => {
    const blackoutDates = basicSchedule.blackout_dates_input
      .split(',').map(date => date.trim()).filter(date => date.length > 0);

    await onScheduleUpdate('basic', {
      schedule_start_time: basicSchedule.schedule_start_time,
      schedule_end_time: basicSchedule.schedule_end_time,
      days_open: basicSchedule.days_open,
      max_appointments_per_day: Number(basicSchedule.max_appointments_per_day),
      blackout_dates: blackoutDates,
    });

    const start = basicSchedule.schedule_start_time;
    const end = basicSchedule.schedule_end_time;
    const days = basicSchedule.days_open || [];
    if (start && end && days.length > 0) {
      const generatedBlocks: ScheduleBlock[] = days.map((d: any) => ({
        weekday: d, start_time: start, end_time: end,
        capacity_per_block: basicSchedule.max_appointments_per_day ? Number(basicSchedule.max_appointments_per_day) : undefined,
      }));
      setLocalScheduleBlocks(generatedBlocks);
      await onScheduleUpdate('blocks', generatedBlocks);
    }
    setShowRegenerateDialog(false);
    setShowBasicSettings(false);
  };

  const doctorName = doctor?.first_name || doctor?.last_name
    ? `Dr. ${doctor.first_name || ''} ${doctor.middle_name || ''} ${doctor.last_name || ''}`.replace(/\s+/g, ' ').trim()
    : null;

  const initials = doctor?.first_name && doctor?.last_name
    ? `${doctor.first_name[0]}${doctor.last_name[0]}` : '?';

  return (
    <Box sx={{ fontFamily: "'Outfit', sans-serif" }}>

      {/* ─── Doctor Selector + Info Card ─── */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: '28px',
          border: '1px solid rgba(226, 232, 240, 0.6)',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.9) 100%)',
          backdropFilter: 'blur(20px)',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.04)',
          transition: 'all 0.3s ease',
          '&:hover': { boxShadow: '0 12px 40px rgba(0,0,0,0.06)' }
        }}
      >
        {/* Top Row: Title + Doctor Picker */}
        <Box
          sx={{
            px: { xs: 2.5, md: 4 },
            py: 3,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            borderBottom: doctorInfoOpen ? '1px solid rgba(226, 232, 240, 0.5)' : 'none',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {doctorName && (
              <Avatar
                sx={{
                  width: 52, height: 52,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.3)',
                  border: '3px solid white'
                }}
              >
                {initials}
              </Avatar>
            )}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                {doctorName || 'Select a Doctor'}
              </Typography>
              <Typography variant="body2" sx={{ color: '#94a3b8', fontWeight: 500, mt: 0.3 }}>
                {doctor?.specialization ? `${doctor.specialization} Specialist` : 'Choose a doctor to configure their schedule'}
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => setDoctorInfoOpen(v => !v)}
              sx={{
                ml: 1,
                bgcolor: 'rgba(241, 245, 249, 0.8)',
                transition: 'all 0.2s',
                '&:hover': { bgcolor: '#e2e8f0', transform: 'scale(1.05)' }
              }}
            >
              {doctorInfoOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>

          {selectDoctorProps && (
            <FormControl size="small" sx={{ minWidth: 260, ...premiumInputSx }}>
              <Select
                value={selectDoctorProps.selectedDoctorId}
                onChange={(e) => selectDoctorProps.handleDoctorChange(e.target.value)}
                displayEmpty
                disabled={isLoading}
                renderValue={(val) => {
                  if (!val) return <Typography sx={{ color: '#94a3b8', fontWeight: 500 }}>Choose a doctor...</Typography>;
                  const d = selectDoctorProps.doctors?.find((x) => (x.user_id || x.id) === val);
                  return d ? (
                    <Typography sx={{ fontWeight: 700, color: '#1e293b' }}>
                      Dr. {d.first_name} {d.last_name}
                    </Typography>
                  ) : '';
                }}
              >
                {selectDoctorProps.doctorsLoading && (
                  <MenuItem value="" disabled>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <CircularProgress size={16} />
                      <Typography variant="body2">Loading doctors...</Typography>
                    </Box>
                  </MenuItem>
                )}
                {!selectDoctorProps.doctorsLoading && Array.isArray(selectDoctorProps.doctors) && selectDoctorProps.doctors.length === 0 && (
                  <MenuItem value="" disabled>
                    <Typography variant="body2" color="text.secondary">No doctors found</Typography>
                  </MenuItem>
                )}
                {selectDoctorProps.doctors?.map((doc) => (
                  <MenuItem key={doc.user_id || doc.id} value={doc.user_id || doc.id} sx={{ py: 1.5, borderRadius: '8px', mx: 0.5, mb: 0.5 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>
                        Dr. {doc.first_name} {doc.last_name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        {doc.specialization} • {doc.license_number}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Box>

        {/* Doctor Detail Cards */}
        <Collapse in={doctorInfoOpen} timeout="auto" unmountOnExit>
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: 3 }}>
            {doctorName ? (
              <Grid container spacing={2.5}>
                {[
                  { icon: <LocalHospitalRoundedIcon sx={{ fontSize: 20 }} />, label: 'Specialization', value: doctor?.specialization || '—', color: '#3b82f6' },
                  { icon: <BadgeRoundedIcon sx={{ fontSize: 20 }} />, label: 'License', value: doctor?.license_number || '—', color: '#8b5cf6' },
                  { icon: <SchoolRoundedIcon sx={{ fontSize: 20 }} />, label: 'Clinic', value: doctor?.clinic || '—', color: '#10b981' },
                  { icon: <CalendarMonthRoundedIcon sx={{ fontSize: 20 }} />, label: 'Schedule Blocks', value: `${localScheduleBlocks.length} configured`, color: '#f59e0b' },
                ].map((item, i) => (
                  <Grid item xs={6} md={3} key={i}>
                    <Box
                      sx={{
                        p: 2.5,
                        borderRadius: '18px',
                        bgcolor: `${item.color}08`,
                        border: `1px solid ${item.color}15`,
                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: `0 8px 24px ${item.color}15`,
                          bgcolor: `${item.color}12`
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                        <Box sx={{
                          p: 0.8, borderRadius: '10px',
                          bgcolor: `${item.color}15`, color: item.color,
                          display: 'flex'
                        }}>
                          {item.icon}
                        </Box>
                        <Typography variant="caption" sx={{
                          color: '#64748b', fontWeight: 700,
                          textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.68rem'
                        }}>
                          {item.label}
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '0.95rem' }}>
                        {item.value}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Alert severity="info" sx={{ borderRadius: '16px', bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                Select a doctor above to view their profile and configure schedules.
              </Alert>
            )}
          </Box>
        </Collapse>
      </Paper>

      {/* ─── Tab Navigation ─── */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: '20px',
          border: '1px solid rgba(226, 232, 240, 0.6)',
          background: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(20px)',
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0,0,0,0.02)'
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            px: 2,
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              minHeight: 56,
              color: '#94a3b8',
              transition: 'all 0.25s',
              borderRadius: '12px',
              mx: 0.5,
              my: 1,
              '&:hover': { color: '#334155', bgcolor: 'rgba(241, 245, 249, 0.8)' },
              '&.Mui-selected': { color: '#1e293b' }
            },
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)',
              boxShadow: '0 -2px 12px rgba(59, 130, 246, 0.4)'
            }
          }}
        >
          <Tab
            icon={<AccessTimeRoundedIcon sx={{ fontSize: 20 }} />}
            iconPosition="start"
            label="Weekly Schedules"
            disableRipple
          />
          <Tab
            icon={<EventBusyRoundedIcon sx={{ fontSize: 20 }} />}
            iconPosition="start"
            label="Exceptions"
            disableRipple
          />
        </Tabs>
      </Paper>

      {/* ─── Tab 0: Weekly Schedules ─── */}
      {tab === 0 && (
        <>
          {/* Quick Setup / Reset Template */}
          {(isInitialSetup || showBasicSettings) && (
            <Paper
              elevation={0}
              sx={{
                mb: 3,
                borderRadius: '28px',
                border: '1px solid rgba(226, 232, 240, 0.6)',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(239,246,255,0.7) 100%)',
                backdropFilter: 'blur(20px)',
                overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(59, 130, 246, 0.06)',
              }}
            >
              <Box sx={{ p: { xs: 3, md: 4 } }}>
                {/* Section Header */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <Box sx={{
                    p: 1.5, borderRadius: '16px',
                    background: isInitialSetup
                      ? 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)'
                      : 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
                    color: '#fff', display: 'flex',
                    boxShadow: isInitialSetup
                      ? '0 6px 20px rgba(59, 130, 246, 0.3)'
                      : '0 6px 20px rgba(245, 158, 11, 0.3)'
                  }}>
                    {isInitialSetup ? <AutoFixHighRoundedIcon /> : <RestartAltRoundedIcon />}
                  </Box>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                      {isInitialSetup ? 'Quick Setup Wizard' : 'Reset Schedule Template'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                      {isInitialSetup
                        ? 'Define default hours & working days to auto-generate time blocks'
                        : 'Regenerate all blocks from template — custom changes will be lost'}
                    </Typography>
                  </Box>
                </Box>

                {/* Time & Capacity Row */}
                <Grid container spacing={2.5} sx={{ mb: 4 }}>
                  <Grid item xs={12} sm={4} md={3}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 1, display: 'block' }}>
                      Start Time
                    </Typography>
                    <TextField
                      type="time"
                      value={basicSchedule.schedule_start_time}
                      onChange={handleBasicScheduleChange('schedule_start_time')}
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      disabled={disabled}
                      sx={premiumInputSx}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4} md={3}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 1, display: 'block' }}>
                      End Time
                    </Typography>
                    <TextField
                      type="time"
                      value={basicSchedule.schedule_end_time}
                      onChange={handleBasicScheduleChange('schedule_end_time')}
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      disabled={disabled}
                      sx={premiumInputSx}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4} md={3}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 1, display: 'block' }}>
                      Max Appointments
                    </Typography>
                    <TextField
                      type="number"
                      placeholder="e.g. 20"
                      value={basicSchedule.max_appointments_per_day}
                      onChange={handleBasicScheduleChange('max_appointments_per_day')}
                      fullWidth
                      disabled={disabled}
                      sx={premiumInputSx}
                    />
                  </Grid>
                  <Grid item xs={12} sm={12} md={3}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'transparent', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 1, display: { xs: 'none', md: 'block' } }}>
                      Action
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={handleSaveBasicSchedule}
                      disabled={isLoading || disabled}
                      fullWidth
                      startIcon={isLoading ? <CircularProgress size={18} color="inherit" /> : (isInitialSetup ? <AutoFixHighRoundedIcon /> : <RestartAltRoundedIcon />)}
                      sx={{
                        height: 56,
                        borderRadius: '16px',
                        background: isInitialSetup
                          ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%)'
                          : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        boxShadow: isInitialSetup
                          ? '0 6px 20px rgba(59, 130, 246, 0.35)'
                          : '0 6px 20px rgba(245, 158, 11, 0.35)',
                        fontWeight: 700,
                        textTransform: 'none',
                        fontSize: '0.9rem',
                        letterSpacing: '-0.01em',
                        transition: 'all 0.25s',
                        '&:hover': {
                          transform: 'translateY(-1px)',
                          boxShadow: isInitialSetup
                            ? '0 10px 28px rgba(59, 130, 246, 0.4)'
                            : '0 10px 28px rgba(245, 158, 11, 0.4)',
                        }
                      }}
                    >
                      {isInitialSetup ? 'Generate Blocks' : 'Regenerate'}
                    </Button>
                  </Grid>
                </Grid>

                {/* Working Days - Premium Pill Selector */}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 2, display: 'block' }}>
                    Working Days
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
                    {/* All Days Toggle */}
                    <Tooltip title={basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? 'Deselect all' : 'Select all days'} placement="top">
                      <Button
                        variant={basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? "contained" : "outlined"}
                        onClick={handleToggleAllDays}
                        disabled={disabled}
                        sx={{
                          borderRadius: '14px',
                          textTransform: 'none',
                          fontWeight: 700,
                          px: 3, py: 1.2,
                          fontSize: '0.85rem',
                          borderColor: basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? 'transparent' : '#cbd5e1',
                          color: basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? '#fff' : '#475569',
                          bgcolor: basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? '#3b82f6' : 'rgba(255,255,255,0.8)',
                          boxShadow: basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? '0 4px 14px rgba(59, 130, 246, 0.3)' : 'none',
                          transition: 'all 0.25s',
                          '&:hover': {
                            bgcolor: basicSchedule.days_open.length === WEEKDAY_OPTIONS.length ? '#2563eb' : '#f1f5f9',
                            transform: 'translateY(-1px)'
                          }
                        }}
                      >
                        All Days
                      </Button>
                    </Tooltip>

                    <Box sx={{ width: '1px', height: 32, bgcolor: '#e2e8f0', mx: 0.5 }} />

                    {WEEKDAY_OPTIONS.map((day) => {
                      const isSelected = basicSchedule.days_open.includes(day.value);
                      const isWeekend = day.value === 'SAT' || day.value === 'SUN';
                      return (
                        <Tooltip title={day.full} placement="top" key={day.value}>
                          <Button
                            variant={isSelected ? "contained" : "outlined"}
                            onClick={() => handleDaysOpenChange(day.value)}
                            disabled={disabled}
                            sx={{
                              borderRadius: '14px',
                              textTransform: 'none',
                              fontWeight: 700,
                              minWidth: 0,
                              px: 2.5, py: 1.2,
                              fontSize: '0.85rem',
                              borderColor: isSelected ? 'transparent' : '#e2e8f0',
                              color: isSelected ? (isWeekend ? '#fff' : '#1e293b') : '#94a3b8',
                              bgcolor: isSelected
                                ? (isWeekend ? '#8b5cf6' : '#dbeafe')
                                : 'rgba(255,255,255,0.6)',
                              boxShadow: isSelected ? (isWeekend ? '0 4px 14px rgba(139, 92, 246, 0.25)' : '0 2px 8px rgba(59, 130, 246, 0.1)') : 'none',
                              transition: 'all 0.25s',
                              '&:hover': {
                                bgcolor: isSelected
                                  ? (isWeekend ? '#7c3aed' : '#bfdbfe')
                                  : '#f8fafc',
                                transform: 'translateY(-1px)',
                                borderColor: isSelected ? 'transparent' : '#cbd5e1'
                              }
                            }}
                          >
                            {day.label}
                          </Button>
                        </Tooltip>
                      );
                    })}
                  </Box>
                </Box>

                {/* Blackout Dates */}
                <Box sx={{ mt: 4 }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.7rem', mb: 1, display: 'block' }}>
                    Blackout Dates
                  </Typography>
                  <TextField
                    value={basicSchedule.blackout_dates_input}
                    onChange={handleBlackoutDatesChange}
                    fullWidth
                    placeholder="2024-12-25, 2024-01-01"
                    helperText="Comma-separated YYYY-MM-DD dates when the doctor is unavailable"
                    disabled={disabled}
                    sx={premiumInputSx}
                  />
                </Box>

                {/* Cancel for Reset scenario */}
                {!isInitialSetup && showBasicSettings && (
                  <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      onClick={() => setShowBasicSettings(false)}
                      sx={{
                        borderRadius: '14px',
                        borderColor: '#e2e8f0',
                        color: '#64748b',
                        fontWeight: 700,
                        textTransform: 'none',
                        px: 3,
                        transition: 'all 0.2s',
                        '&:hover': { borderColor: '#cbd5e1', bgcolor: '#f8fafc' }
                      }}
                    >
                      Cancel
                    </Button>
                  </Box>
                )}
              </Box>
            </Paper>
          )}

          {/* Weekly Schedule Blocks List */}
          {!isInitialSetup && !showBasicSettings && (
            <Paper
              elevation={0}
              sx={{
                mb: 3,
                borderRadius: '28px',
                border: '1px solid rgba(226, 232, 240, 0.6)',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.9) 100%)',
                backdropFilter: 'blur(20px)',
                overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(0,0,0,0.04)',
              }}
            >
              <Box sx={{ p: { xs: 3, md: 4 } }}>
                {/* Header Row */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{
                      p: 1.5, borderRadius: '16px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                      color: '#fff', display: 'flex',
                      boxShadow: '0 6px 20px rgba(59, 130, 246, 0.3)'
                    }}>
                      <CalendarMonthRoundedIcon />
                    </Box>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                        Weekly Schedule Blocks
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                        {hasScheduleChanges
                          ? 'You have unsaved changes — click Save to persist'
                          : `${localScheduleBlocks.length} blocks configured • All saved`}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Button
                      variant="outlined"
                      onClick={() => setShowBasicSettings(true)}
                      disabled={isLoading || disabled}
                      startIcon={<RestartAltRoundedIcon />}
                      sx={{
                        borderRadius: '14px',
                        borderColor: '#fbbf24',
                        color: '#d97706',
                        fontWeight: 700,
                        textTransform: 'none',
                        px: 2.5,
                        transition: 'all 0.2s',
                        '&:hover': {
                          borderColor: '#f59e0b',
                          bgcolor: '#fffbeb',
                          transform: 'translateY(-1px)'
                        }
                      }}
                    >
                      Reset Template
                    </Button>
                    {hasScheduleChanges && (
                      <Button
                        variant="contained"
                        onClick={() => onScheduleUpdate('blocks', localScheduleBlocks)}
                        disabled={isLoading || disabled}
                        startIcon={isLoading ? <CircularProgress size={18} color="inherit" /> : <SaveRoundedIcon />}
                        sx={{
                          borderRadius: '14px',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          boxShadow: '0 6px 20px rgba(16, 185, 129, 0.3)',
                          fontWeight: 700,
                          textTransform: 'none',
                          px: 3,
                          transition: 'all 0.25s',
                          '&:hover': {
                            transform: 'translateY(-1px)',
                            boxShadow: '0 10px 28px rgba(16, 185, 129, 0.4)'
                          }
                        }}
                      >
                        Save Changes
                      </Button>
                    )}
                  </Box>
                </Box>

                <DoctorScheduleBlocksEditor
                  blocks={localScheduleBlocks}
                  onBlocksChange={setLocalScheduleBlocks}
                  // @ts-ignore
                  disabled={disabled}
                />
              </Box>
            </Paper>
          )}
        </>
      )}

      {/* ─── Tab 1: Exceptions ─── */}
      {tab === 1 && (
        <DoctorExceptionsCalendar
          exceptions={localExceptionBlocks}
          onChange={(exceptions) => setLocalExceptionBlocks(exceptions as any)}
          disabled={disabled}
          doctorId={doctorUserId}
          onSave={(exceptions) => onScheduleUpdate('exceptions', exceptions)}
        />
      )}

      {/* ─── Regeneration Confirmation Dialog ─── */}
      <Dialog
        open={showRegenerateDialog}
        onClose={() => { setShowRegenerateDialog(false); setShowBasicSettings(false); }}
        PaperProps={{
          sx: {
            background: 'rgba(255,255,255,0.97)',
            backdropFilter: 'blur(24px)',
            borderRadius: '28px',
            boxShadow: '0 24px 64px rgba(0,0,0,0.15)',
            border: '1px solid rgba(255,255,255,0.3)',
            minWidth: 450,
            maxWidth: 550,
            overflow: 'hidden'
          }
        }}
      >
        {/* Orange gradient header strip */}
        <Box sx={{ height: 4, background: 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)' }} />

        <DialogTitle sx={{
          fontWeight: 800,
          fontSize: '1.4rem',
          color: '#0f172a',
          letterSpacing: '-0.02em',
          pt: 4,
          textAlign: 'center',
        }}>
          🔄 Reset to Template?
        </DialogTitle>
        <DialogContent sx={{ px: 4, py: 2, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ color: '#475569', fontWeight: 500, fontSize: '1rem', lineHeight: 1.7, mb: 2 }}>
            This will regenerate all weekly blocks from the template and{' '}
            <strong style={{ color: '#dc2626' }}>replace your custom time slots</strong>.
          </Typography>
          <Box sx={{
            p: 2.5, borderRadius: '16px',
            bgcolor: '#fffbeb', border: '1px solid #fde68a'
          }}>
            <Typography variant="body2" sx={{ color: '#92400e', fontWeight: 500, fontSize: '0.9rem' }}>
              💡 Tip: Use this when you want a fresh start. Current customizations will be lost.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 4, pb: 4, pt: 2, justifyContent: 'center', gap: 2 }}>
          <Button
            onClick={() => { setShowRegenerateDialog(false); setShowBasicSettings(false); }}
            sx={{
              borderRadius: '14px', fontWeight: 700, color: '#64748b',
              border: '2px solid #e2e8f0', px: 3, py: 1.2,
              textTransform: 'none', fontSize: '0.95rem',
              transition: 'all 0.25s',
              '&:hover': {
                bgcolor: '#f8fafc', borderColor: '#cbd5e1',
                transform: 'translateY(-1px)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
              }
            }}
          >
            Keep Custom
          </Button>
          <Button
            onClick={performSaveBasicSchedule}
            disabled={isLoading}
            sx={{
              borderRadius: '14px', fontWeight: 700,
              bgcolor: '#f59e0b', color: 'white',
              px: 3, py: 1.2,
              textTransform: 'none', fontSize: '0.95rem',
              boxShadow: '0 6px 20px rgba(245,158,11,0.3)',
              transition: 'all 0.25s',
              '&:hover': {
                bgcolor: '#d97706',
                transform: 'translateY(-1px)',
                boxShadow: '0 10px 28px rgba(245,158,11,0.4)'
              }
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : 'Yes, Reset'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DoctorScheduleEditor;
