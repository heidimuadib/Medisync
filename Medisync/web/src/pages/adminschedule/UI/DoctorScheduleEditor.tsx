import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Divider,
  Alert,
  CircularProgress,
  IconButton,
  Paper,
  Collapse,
  Tabs,
  Tab
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { Doctor, ScheduleBlock, ExceptionBlock } from '../logic/useScheduleManagement';
import DoctorScheduleBlocksEditor from './DoctorScheduleBlocksEditor';
import DoctorExceptionsEditor from './DoctorExceptionsEditor';
import DoctorExceptionsCalendar from './DoctorExceptionsCalendar';

interface DoctorPickerProps {
  selectedDoctorId: string;
  doctors: any[];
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
  const disabled = isDisabled || !doctor?.id;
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

  const handleBlackoutDatesChange = (e: any) => {
    setBasicSchedule(prev => ({ ...prev, blackout_dates_input: e.target.value }));
  };

  const handleSaveBasicSchedule = async () => {
    if (disabled) return;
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

  return (
    <Box>
      {/* Dedicated Doctor Info Card with picker on the right */}
      <Paper elevation={2} sx={{ mb: 3, borderRadius: 3, transition: 'box-shadow 0.2s', boxShadow: doctorInfoOpen ? 3 : 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }} onClick={() => setDoctorInfoOpen(v => !v)}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#334155' }}>
              Doctor Information
            </Typography>
            <IconButton size="small">
              {doctorInfoOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          {/* Doctor picker right of info */}
          {selectDoctorProps && (
            <FormControl sx={{ minWidth: 240, ml: 2 }} size="small" disabled={isLoading}>
              <InputLabel>Choose a doctor</InputLabel>
              <Select
                value={selectDoctorProps.selectedDoctorId}
                onChange={e => selectDoctorProps.handleDoctorChange(e.target.value)}
                label="Choose a doctor"
                displayEmpty
                sx={{
                  bgcolor: 'white', borderRadius: 2,
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#94a3b8' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#3b82f6' },
                  boxShadow: '0 4px 16px rgba(2, 6, 23, 0.05)'
                }}
                renderValue={val => {
                  if (!val) return 'Select a doctor…';
                  const d = selectDoctorProps.doctors?.find((x: any) => x.id === val);
                  return d ? `Dr. ${d.first_name} ${d.last_name} • ${d.specialization}` : 'Select a doctor…';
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
                {(!selectDoctorProps.doctorsLoading && Array.isArray(selectDoctorProps.doctors) && selectDoctorProps.doctors.length === 0) && (
                  <MenuItem value="" disabled>
                    <Typography variant="body2" color="text.secondary">No doctors found</Typography>
                  </MenuItem>
                )}
                {selectDoctorProps.doctorsError && (
                  <MenuItem value="" disabled>
                    <Typography variant="body2" color="error">Failed to load doctors</Typography>
                  </MenuItem>
                )}
                {selectDoctorProps.doctors?.map((doctor: any) => (
                  <MenuItem key={doctor.id} value={doctor.id} sx={{ py: 1.25 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>Dr. {doctor.first_name} {doctor.last_name}</Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>{doctor.specialization} • {doctor.license_number}</Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Box>
        <Collapse in={doctorInfoOpen} timeout="auto" unmountOnExit>
          <CardContent sx={{ pt: 1 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Name</Typography>
                <Typography variant="body1">
                  {doctor?.first_name || doctor?.last_name ? (
                    <>Dr. {doctor.first_name || ''} {doctor.middle_name || ''} {doctor.last_name || ''}</>
                  ) : (
                    <>&nbsp;</>
                  )}
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Specialization</Typography>
                <Typography variant="body1">{doctor?.specialization || ''}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">License Number</Typography>
                <Typography variant="body1">{doctor?.license_number || ''}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="body2" color="text.secondary">Clinic</Typography>
                <Typography variant="body1">{doctor?.clinic || ''}</Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Collapse>
      </Paper>

      {/* Tabs for Basic Schedule and Exceptions */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 3, background: '#f8fafc', borderRadius: 2, px: 2 }}
        indicatorColor="primary"
        textColor="primary"
        variant="fullWidth"
      >
        <Tab label="Weekly Schedules" />
        <Tab label="Exceptions" />
      </Tabs>

      {tab === 0 && (
        <>
          {/* Basic Schedule Settings */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Basic Schedule Settings
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={3}>
                  <TextField
                    label="Start Time"
                    type="time"
                    value={basicSchedule.schedule_start_time}
                    onChange={handleBasicScheduleChange('schedule_start_time')}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    disabled={disabled}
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
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                    <Button
                      variant="contained"
                      onClick={handleSaveBasicSchedule}
                      disabled={isLoading || disabled}
                      fullWidth
                    >
                      {isLoading ? <CircularProgress size={20} /> : 'Save Basic Settings'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>

              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Working Days
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {WEEKDAY_OPTIONS.map((day) => (
                    <FormControlLabel
                      key={day.value}
                      control={
                        <Checkbox
                          checked={basicSchedule.days_open.includes(day.value)}
                          onChange={handleDaysOpenChange(day.value)}
                          disabled={disabled}
                        />
                      }
                      label={day.label}
                    />
                  ))}
                </Box>
              </Box>

              <Box sx={{ mt: 2 }}>
                <TextField
                  label="Blackout Dates (comma-separated, YYYY-MM-DD format)"
                  value={basicSchedule.blackout_dates_input}
                  onChange={handleBlackoutDatesChange}
                  fullWidth
                  placeholder="2024-12-25, 2024-01-01"
                  helperText="Enter dates when the doctor is completely unavailable"
                  disabled={disabled}
                />
              </Box>
            </CardContent>
          </Card>

          {/* Weekly Schedule Blocks */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Weekly Schedule Blocks
                </Typography>
                <Button
                  variant="contained"
                  onClick={handleSaveScheduleBlocks}
                  disabled={isLoading || disabled}
                >
                  {isLoading ? <CircularProgress size={20} /> : 'Save Weekly Blocks'}
                </Button>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Define recurring weekly time blocks for this doctor. These will be used as the default schedule.
              </Typography>
              <DoctorScheduleBlocksEditor
                blocks={localScheduleBlocks}
                onBlocksChange={handleScheduleBlocksChange}
                // @ts-ignore
                disabled={disabled}
              />
            </CardContent>
          </Card>
        </>
      )}

      {tab === 1 && (
        <DoctorExceptionsCalendar
          exceptions={localExceptionBlocks}
          onChange={setLocalExceptionBlocks}
          disabled={disabled}
          doctorId={doctor?.id}
          onSave={(exceptions) => onScheduleUpdate('exceptions', exceptions)}
        />
      )}
    </Box>
  );
};

export default DoctorScheduleEditor;
