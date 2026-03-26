import React, { useState } from 'react';
import { Box, Typography, Card, CardContent, Grid, TextField, Button, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel, CircularProgress, IconButton, Paper, Collapse, Tabs, Tab, Alert, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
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
  
  // Determine if this is initial setup (no blocks exist)
  const isInitialSetup = localScheduleBlocks.length === 0;

  React.useEffect(() => {
    setBasicSchedule({
      schedule_start_time: doctor?.schedule_start_time || '',
      schedule_end_time: doctor?.schedule_end_time || '',
      days_open: doctor?.days_open || ([] as string[]),
      max_appointments_per_day: (doctor?.max_appointments_per_day as any) || '',
      blackout_dates_input: (doctor?.blackout_dates || []).join(', '),
    });
  }, [doctor?.id, doctor?.user_id, doctor?.schedule_start_time, doctor?.schedule_end_time, doctor?.days_open, doctor?.max_appointments_per_day, doctor?.blackout_dates]);

  React.useEffect(() => {
    setLocalScheduleBlocks(scheduleBlocks);
  }, [scheduleBlocks]);

  React.useEffect(() => {
    // Only update if data actually changed to prevent flicker from query refetches
    setLocalExceptionBlocks(prev => {
      const prevKey = JSON.stringify(prev.map(e => ({ d: e.exception_date, c: e.is_closed, r: e.reason })).sort((a, b) => a.d.localeCompare(b.d)));
      const nextKey = JSON.stringify(exceptionBlocks.map(e => ({ d: e.exception_date, c: e.is_closed, r: e.reason })).sort((a, b) => a.d.localeCompare(b.d)));
      return prevKey === nextKey ? prev : exceptionBlocks;
    });
  }, [exceptionBlocks]);

  const WEEKDAY_OPTIONS = [
    { value: 'MON', label: 'Monday' },
    { value: 'TUE', label: 'Tuesday' },
    { value: 'WED', label: 'Wednesday' },
    { value: 'THU', label: 'Thursday' },
    { value: 'FRI', label: 'Friday' },
    { value: 'SAT', label: 'Saturday' },
    { value: 'SUN', label: 'Sunday' },
  ];

  const handleBasicScheduleChange = (field: string) => (e: any) => {
    setBasicSchedule(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleDaysOpenChange = (day: string) => (e: any) => {
    setBasicSchedule(prev => {
      const currentDays = prev.days_open || [];
      if (e.target.checked) {
        return { ...prev, days_open: [...currentDays, day] };
      } else {
        return { ...prev, days_open: currentDays.filter(d => d !== day) };
      }
    });
  };

  const handleToggleAllDays = (e: any) => {
    const checked = e.target.checked;
    setBasicSchedule(prev => ({
      ...prev,
      days_open: checked ? WEEKDAY_OPTIONS.map(d => d.value) : [],
    }));
  };

  const handleBlackoutDatesChange = (e: any) => {
    setBasicSchedule(prev => ({ ...prev, blackout_dates_input: e.target.value }));
  };

  const handleSaveBasicSchedule = async () => {
    if (disabled) return;
    
    // Check if there are existing custom blocks (reset scenario)
    if (localScheduleBlocks.length > 0 && !isInitialSetup) {
      // Show confirmation dialog for reset
      setShowRegenerateDialog(true);
      return;
    }
    
    // If no existing blocks (initial setup), proceed directly
    await performSaveBasicSchedule();
  };

  const handleShowResetTemplate = () => {
    setShowBasicSettings(true);
  };

  const handleCancelBasicSettings = () => {
    setShowBasicSettings(false);
  };

  const performSaveBasicSchedule = async () => {
    const blackoutDates = basicSchedule.blackout_dates_input
      .split(',')
      .map(date => date.trim())
      .filter(date => date.length > 0);

    // 1) Save basic schedule settings
    await onScheduleUpdate('basic', {
      schedule_start_time: basicSchedule.schedule_start_time,
      schedule_end_time: basicSchedule.schedule_end_time,
      days_open: basicSchedule.days_open,
      max_appointments_per_day: Number(basicSchedule.max_appointments_per_day),
      blackout_dates: blackoutDates,
    });

    // 2) Generate weekly blocks from basic settings (source of truth)
    const start = basicSchedule.schedule_start_time;
    const end = basicSchedule.schedule_end_time;
    const days = basicSchedule.days_open || [];
    if (start && end && days.length > 0) {
      const generatedBlocks: ScheduleBlock[] = days.map((d: any) => ({
        weekday: d,
        start_time: start,
        end_time: end,
        // Map max per day to capacity per block as a simple default; user can refine later
        capacity_per_block: basicSchedule.max_appointments_per_day ? Number(basicSchedule.max_appointments_per_day) : undefined,
      }));
      setLocalScheduleBlocks(generatedBlocks);
      await onScheduleUpdate('blocks', generatedBlocks);
    }
    
    // Close dialog if it was open
    setShowRegenerateDialog(false);
    
    // Hide basic settings after successful save (move to weekly blocks view)
    setShowBasicSettings(false);
  };

  const handleCancelRegenerate = () => {
    setShowRegenerateDialog(false);
    setShowBasicSettings(false);
  };

  const handleScheduleBlocksChange = (blocks: ScheduleBlock[]) => {
    setLocalScheduleBlocks(blocks);
  };

  const handleSaveScheduleBlocks = () => {
    onScheduleUpdate('blocks', localScheduleBlocks);
  };

  const handleExceptionBlocksChange = (exceptions: ExceptionBlock[]) => {
    setLocalExceptionBlocks(exceptions);
  };

  const handleSaveExceptionBlocks = () => {
    onScheduleUpdate('exceptions', localExceptionBlocks);
  };

  const doctorDetails = [
    {
      label: 'Name',
      value:
        doctor?.first_name || doctor?.last_name
          ? `Dr. ${doctor.first_name || ''} ${doctor.middle_name || ''} ${doctor.last_name || ''}`.replace(/\s+/g, ' ').trim()
          : '—',
    },
    {
      label: 'Specialization',
      value: doctor?.specialization || '—',
    },
    {
      label: 'License Number',
      value: doctor?.license_number || '—',
    },
    {
      label: 'Clinic',
      value: doctor?.clinic || '—',
    },
  ];

  return (
    <Box>
      {/* Dedicated Doctor Info Card with picker on the right */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: '24px',
          transition: 'all 0.3s ease',
          boxShadow: doctorInfoOpen ? '0 12px 40px rgba(0,0,0,0.05)' : '0 4px 12px rgba(0,0,0,0.02)',
          border: '1px solid rgba(226, 232, 240, 0.8)',
          background: 'rgba(255, 255, 255, 0.6)',
          backdropFilter: 'blur(10px)',
          overflow: 'hidden'
        }}
      >
        <Box
          sx={{
            px: { xs: 2, md: 3 },
            py: 2.5,
            borderBottom: doctorInfoOpen ? '1px solid rgba(226, 232, 240, 0.8)' : 'none',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                Doctor Information
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
                Select a doctor to view credentials & schedules
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => setDoctorInfoOpen((v) => !v)}
              sx={{
                bgcolor: 'rgba(241, 245, 249, 0.5)',
                '&:hover': { bgcolor: 'rgba(241, 245, 249, 1)' }
              }}
            >
              {doctorInfoOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>

          {selectDoctorProps && (
            <Box sx={{ flex: '0 0 auto', width: { xs: '100%', sm: 240 } }}>
              <FormControl size="small" fullWidth disabled={isLoading}>
                <Select
                  value={selectDoctorProps.selectedDoctorId}
                  onChange={(e) => selectDoctorProps.handleDoctorChange(e.target.value)}
                  displayEmpty
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.8)',
                    borderRadius: '12px',
                    height: 44,
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#94a3b8' },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#3b82f6', borderWidth: '2px' },
                    boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
                  }}
                  renderValue={(val) => {
                    if (!val) return <Typography sx={{ color: '#94a3b8' }}>Choose a doctor...</Typography>;
                    const d = selectDoctorProps.doctors?.find((x) => (x.user_id || x.id) === val);
                    return d ? (
                      <Typography sx={{ fontWeight: 600, color: '#1e293b' }}>
                        Dr. {d.first_name} {d.last_name}
                      </Typography>
                    ) : '';
                  }}
                >
                  {selectDoctorProps.doctorsLoading && (
                    <MenuItem value="" disabled>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={16} />
                        <Typography variant="body2">Loading doctors...</Typography>
                      </Box>
                    </MenuItem>
                  )}
                  {!selectDoctorProps.doctorsLoading &&
                    Array.isArray(selectDoctorProps.doctors) &&
                    selectDoctorProps.doctors.length === 0 && (
                      <MenuItem value="" disabled>
                        <Typography variant="body2" color="text.secondary">
                          No doctors found
                        </Typography>
                      </MenuItem>
                    )}
                  {selectDoctorProps.doctorsError && (
                    <MenuItem value="" disabled>
                      <Typography variant="body2" color="error">
                        Failed to load doctors
                      </Typography>
                    </MenuItem>
                  )}
                  {selectDoctorProps.doctors?.map((doctor) => (
                    <MenuItem key={doctor.user_id || doctor.id} value={doctor.user_id || doctor.id} sx={{ py: 1.5 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>
                          Dr. {doctor.first_name} {doctor.last_name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>
                          {doctor.specialization} • {doctor.license_number}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          )}
        </Box>
        <Collapse in={doctorInfoOpen} timeout="auto" unmountOnExit>
          <CardContent sx={{ pt: 3, pb: 3, px: 3 }}>
            <Grid container spacing={3}>
              {doctorDetails.map((detail) => (
                <Grid item xs={12} sm={6} md={3} key={detail.label}>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      p: 2,
                      borderRadius: '12px',
                      bgcolor: 'rgba(248, 250, 252, 0.5)',
                      border: '1px solid rgba(226, 232, 240, 0.8)'
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        color: '#64748b',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}
                    >
                      {detail.label}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        fontWeight: 600,
                        color: '#1e293b',
                        fontSize: '0.95rem'
                      }}
                    >
                      {detail.value}
                    </Typography>
                  </Box>
                </Grid>
              ))}
              {!doctor?.first_name && (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ borderRadius: '12px' }}>
                    Select a doctor to view their profile and schedule.
                  </Alert>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Collapse>
      </Paper>

      {/* Tabs for Basic Schedule and Exceptions */}
      <Box sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.8)', mb: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              minHeight: 48,
              color: '#94a3b8',
              transition: 'all 0.2s',
              px: 3,
              '&:hover': { color: '#64748b' },
              '&.Mui-selected': { color: '#3b82f6' }
            },
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 -2px 8px rgba(59, 130, 246, 0.4)'
            }
          }}
        >
          <Tab label="Weekly Schedules" disableRipple />
          <Tab label="Exceptions" disableRipple />
        </Tabs>
      </Box>

      {tab === 0 && (
        <>
          {/* Basic Schedule Settings - Show only during initial setup or when explicitly requested */}
          {(isInitialSetup || showBasicSettings) && (
          <Paper
            elevation={0}
            sx={{
              mb: 3,
              borderRadius: '24px',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              background: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(10px)',
              overflow: 'hidden'
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 1 }}>
                {isInitialSetup ? '📋 Quick Setup Wizard' : '🔄 Reset Schedule Template'}
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', mb: 3, fontStyle: 'italic' }}>
                {isInitialSetup 
                  ? 'Set your default schedule parameters. This will generate your initial weekly blocks that you can customize afterwards.'
                  : 'Update template settings and regenerate weekly blocks. This will replace all current customizations.'}
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} md={3}>
                  <TextField
                    label="Start Time"
                    type="time"
                    value={basicSchedule.schedule_start_time}
                    onChange={handleBasicScheduleChange('schedule_start_time')}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    disabled={disabled}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField
                    label="End Time"
                    type="time"
                    value={basicSchedule.schedule_end_time}
                    onChange={handleBasicScheduleChange('schedule_end_time')}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    disabled={disabled}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField
                    label="Max Appointments/Day"
                    type="number"
                    value={basicSchedule.max_appointments_per_day}
                    onChange={handleBasicScheduleChange('max_appointments_per_day')}
                    fullWidth
                    disabled={disabled}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                    <Button
                      variant="contained"
                      onClick={handleSaveBasicSchedule}
                      disabled={isLoading || disabled}
                      fullWidth
                      sx={{
                        height: 56,
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                        fontWeight: 600,
                        textTransform: 'none',
                        fontSize: '0.95rem'
                      }}
                    >
                      {isLoading ? <CircularProgress size={20} color="inherit" /> : (isInitialSetup ? 'Generate Weekly Blocks' : 'Save & Regenerate')}
                    </Button>
                  </Box>
                </Grid>
              </Grid>

              <Box sx={{ mt: 4 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#475569', mb: 1.5 }}>
                  Working Days
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={basicSchedule.days_open.length === WEEKDAY_OPTIONS.length}
                        indeterminate={
                          basicSchedule.days_open.length > 0 &&
                          basicSchedule.days_open.length < WEEKDAY_OPTIONS.length
                        }
                        onChange={handleToggleAllDays}
                        disabled={disabled}
                        sx={{ '&.Mui-checked': { color: '#3b82f6' } }}
                      />
                    }
                    label={
                      <Typography variant="body2" sx={{ fontWeight: 500, color: '#1e293b' }}>
                        Select all days
                      </Typography>
                    }
                    sx={{
                      m: 0,
                      px: 1.5,
                      py: 0.5,
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor:
                        basicSchedule.days_open.length === WEEKDAY_OPTIONS.length
                          ? '#bfdbfe'
                          : '#e2e8f0',
                      bgcolor:
                        basicSchedule.days_open.length === WEEKDAY_OPTIONS.length
                          ? '#eff6ff'
                          : 'transparent',
                      transition: 'all 0.2s',
                    }}
                  />
                  {WEEKDAY_OPTIONS.map((day) => (
                    <FormControlLabel
                      key={day.value}
                      control={
                        <Checkbox
                          checked={basicSchedule.days_open.includes(day.value)}
                          onChange={handleDaysOpenChange(day.value)}
                          disabled={disabled}
                          sx={{ '&.Mui-checked': { color: '#3b82f6' } }}
                        />
                      }
                      label={
                        <Typography variant="body2" sx={{ fontWeight: 500, color: '#1e293b' }}>
                          {day.label}
                        </Typography>
                      }
                      sx={{
                        m: 0,
                        px: 1.5,
                        py: 0.5,
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: basicSchedule.days_open.includes(day.value) ? '#bfdbfe' : '#e2e8f0',
                        bgcolor: basicSchedule.days_open.includes(day.value) ? '#eff6ff' : 'transparent',
                        transition: 'all 0.2s'
                      }}
                    />
                  ))}
                </Box>
              </Box>

              <Box sx={{ mt: 4 }}>
                <TextField
                  label="Blackout Dates (comma-separated, YYYY-MM-DD format)"
                  value={basicSchedule.blackout_dates_input}
                  onChange={handleBlackoutDatesChange}
                  fullWidth
                  placeholder="2024-12-25, 2024-01-01"
                  helperText="Enter dates when the doctor is completely unavailable"
                  disabled={disabled}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                />
              </Box>
              
              {/* Cancel button for reset scenario */}
              {!isInitialSetup && showBasicSettings && (
                <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    onClick={handleCancelBasicSettings}
                    sx={{
                      borderRadius: '12px',
                      borderColor: '#e2e8f0',
                      color: '#64748b',
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        borderColor: '#cbd5e1',
                        bgcolor: '#f8fafc'
                      }
                    }}
                  >
                    Cancel
                  </Button>
                </Box>
              )}
            </CardContent>
          </Paper>
          )}

          {/* Weekly Schedule Blocks - Show after initial setup */}
          {!isInitialSetup && !showBasicSettings && (
          <Paper
            elevation={0}
            sx={{
              mb: 3,
              borderRadius: '24px',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              background: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(10px)',
              overflow: 'hidden'
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
                  Weekly Schedule Blocks
                </Typography>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button
                    variant="outlined"
                    onClick={handleShowResetTemplate}
                    disabled={isLoading || disabled}
                    sx={{
                      borderRadius: '10px',
                      borderColor: '#f59e0b',
                      color: '#f59e0b',
                      fontWeight: 600,
                      textTransform: 'none',
                      '&:hover': {
                        borderColor: '#d97706',
                        bgcolor: '#fef3c7'
                      }
                    }}
                  >
                    🔄 Reset to Template
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleSaveScheduleBlocks}
                    disabled={isLoading || disabled}
                    sx={{
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                      boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                      fontWeight: 600,
                      textTransform: 'none'
                    }}
                  >
                    {isLoading ? <CircularProgress size={20} color="inherit" /> : 'Save Weekly Blocks'}
                  </Button>
                </Box>
              </Box>
              <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                Customize individual time blocks for each day. Use "Save Weekly Blocks" to preserve your custom configurations.
              </Typography>
              <DoctorScheduleBlocksEditor
                blocks={localScheduleBlocks}
                onBlocksChange={handleScheduleBlocksChange}
                // @ts-ignore
                disabled={disabled}
              />
            </CardContent>
          </Paper>
          )}
        </>
      )}

      {tab === 1 && (
        <DoctorExceptionsCalendar
          exceptions={localExceptionBlocks}
          onChange={(exceptions) => setLocalExceptionBlocks(exceptions as any)}
          disabled={disabled}
          doctorId={doctorUserId}
          onSave={(exceptions) => onScheduleUpdate('exceptions', exceptions)}
        />
      )}

      {/* Confirmation Dialog for Regenerating Blocks */}
      <Dialog
        open={showRegenerateDialog}
        onClose={handleCancelRegenerate}
        PaperProps={{
          sx: {
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 4,
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            border: '1px solid rgba(255,255,255,0.2)',
            minWidth: 450,
            maxWidth: 550,
          }
        }}
      >
        <DialogTitle sx={{
          fontWeight: 800,
          fontSize: '1.5rem',
          color: '#0f172a',
          letterSpacing: '-0.02em',
          pb: 1,
          textAlign: 'center',
          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          🔄 Reset to Template?
        </DialogTitle>
        <DialogContent sx={{ px: 4, py: 3, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ 
            color: '#64748b', 
            fontWeight: 500,
            fontSize: '1.05rem',
            lineHeight: 1.6,
            mb: 2
          }}>
            This will regenerate your weekly blocks from the basic template settings and <strong style={{ color: '#dc2626' }}>replace all custom time slots</strong> you've created.
          </Typography>
          <Typography variant="body2" sx={{ 
            color: '#94a3b8', 
            fontWeight: 400,
            fontSize: '0.95rem',
            fontStyle: 'italic',
            bgcolor: '#fef3c7',
            p: 2,
            borderRadius: 2,
            border: '1px solid #fde68a'
          }}>
            💡 Tip: This is useful when you want to start fresh with a new schedule template. Your current customizations will be lost.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ 
          px: 4, 
          pb: 3, 
          pt: 1, 
          justifyContent: 'center', 
          gap: 2 
        }}>
          <Button 
            onClick={handleCancelRegenerate} 
            sx={{ 
              borderRadius: 3, 
              fontWeight: 700, 
              color: '#64748b', 
              bgcolor: 'transparent', 
              border: '2px solid #e2e8f0',
              px: 3,
              py: 1,
              textTransform: 'none',
              fontSize: '1rem',
              transition: 'all 0.3s ease',
              '&:hover': { 
                bgcolor: '#f8fafc', 
                borderColor: '#cbd5e1',
                transform: 'translateY(-1px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              } 
            }}
          >
            No, Keep Custom Blocks
          </Button>
          <Button 
            onClick={performSaveBasicSchedule} 
            disabled={isLoading}
            sx={{ 
              borderRadius: 3, 
              fontWeight: 700, 
              bgcolor: '#f59e0b', 
              color: 'white',
              px: 3,
              py: 1,
              textTransform: 'none',
              fontSize: '1rem',
              boxShadow: '0 4px 20px rgba(245,158,11,0.3)',
              transition: 'all 0.3s ease',
              '&:hover': { 
                bgcolor: '#d97706',
                transform: 'translateY(-1px)',
                boxShadow: '0 6px 25px rgba(245,158,11,0.4)'
              } 
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : 'Yes, Reset to Template'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DoctorScheduleEditor;
