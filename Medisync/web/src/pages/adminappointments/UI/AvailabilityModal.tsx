import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  IconButton,
  CircularProgress,
  Alert,
  Tooltip,
  TextField,
  MenuItem,
  Collapse,
  Divider
} from '@mui/material';
import { ChevronLeft, ChevronRight, Shuffle, AccessTime, Close } from '@mui/icons-material';
import { useAvailabilityManagement } from '../sharedlogic/useAvailabilityManagement';

interface AvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  doctorId: string;
  doctorName: string;
}

export default function AvailabilityModal({ open, onClose, doctorId, doctorName }: AvailabilityModalProps) {
  const {
    // State
    loading,
    saving,
    error,
    
    // Computed values
    days,
    monthName,
    weekDays,
    firstDayOfWeek,
    
    // Functions
    toggleDay,
    getAvailabilityStatus,
    hasTimeOverride,
    addTimeOverride,
    removeTimeOverride,
    getChanges,
    handleSave,
    handlePrevMonth,
    handleNextMonth,
    getTodayString,
    
    // Setters
    setError
  } = useAvailabilityManagement({ doctorId, isOpen: open });

  // Shuffle functionality state
  const [shuffleMode, setShuffleMode] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('17:00');
  const [shuffleReason, setShuffleReason] = useState<string>('');

  // Generate time options (30-minute intervals from 6 AM to 10 PM)
  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 6; hour < 22; hour++) {
      for (let minute of [0, 30]) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        options.push(timeString);
      }
    }
    return options;
  };

  const timeOptions = generateTimeOptions();

  // Handle shuffle button click
  const handleShuffleClick = () => {
    setShuffleMode(!shuffleMode);
    if (!shuffleMode) {
      // Reset form when opening
      setSelectedDate('');
      setStartTime('09:00');
      setEndTime('17:00');
      setShuffleReason('');
    }
  };

  // Handle shuffle form submission
  const handleShuffleSubmit = () => {
    if (!selectedDate) {
      setError('Please select a date for time setting');
      return;
    }

    if (startTime >= endTime) {
      setError('End time must be after start time');
      return;
    }

    // Add time override using the shared logic
    addTimeOverride(selectedDate, startTime, endTime, shuffleReason);
    setShuffleMode(false);
    setSelectedDate('');
    setStartTime('09:00');
    setEndTime('17:00');
    setShuffleReason('');
  };

  // Handle date selection for shuffle
  const handleDateSelect = (dateString: string) => {
    setSelectedDate(dateString);
  };


  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">
            Manage Availability - {doctorName}
          </Typography>
          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title="Set specific time ranges for dates">
              <Button
                variant={shuffleMode ? "contained" : "outlined"}
                startIcon={<Shuffle />}
                onClick={handleShuffleClick}
                size="small"
                color={shuffleMode ? "primary" : "inherit"}
              >
                Shuffle
              </Button>
            </Tooltip>
            <IconButton onClick={handlePrevMonth} size="small">
              <ChevronLeft />
            </IconButton>
            <Typography variant="h6" minWidth={200} textAlign="center">
              {monthName}
            </Typography>
            <IconButton onClick={handleNextMonth} size="small">
              <ChevronRight />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Shuffle Mode Form */}
        <Collapse in={shuffleMode}>
          <Box sx={{ 
            bgcolor: '#f8f9fa', 
            borderRadius: 2, 
            p: 3, 
            mb: 3,
            border: '1px solid #e9ecef'
          }}>
            <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
              <Typography variant="h6" color="primary" display="flex" alignItems="center" gap={1}>
                <AccessTime />
                Set Custom Time Range
              </Typography>
              <IconButton onClick={() => setShuffleMode(false)} size="small">
                <Close />
              </IconButton>
            </Box>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Click on any date in the calendar below to set custom start/end times for that day.
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      select
                      label="Start Time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      fullWidth
                      size="small"
                    >
                      {timeOptions.map((time) => (
                        <MenuItem key={time} value={time}>
                          {time}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      select
                      label="End Time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      fullWidth
                      size="small"
                    >
                      {timeOptions.map((time) => (
                        <MenuItem key={time} value={time}>
                          {time}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label="Reason (optional)"
                      value={shuffleReason}
                      onChange={(e) => setShuffleReason(e.target.value)}
                      fullWidth
                      size="small"
                      placeholder="e.g., Special consultation hours"
                    />
                  </Grid>
                </Grid>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Selected Date: {selectedDate || 'None'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Click on any date in the main calendar to select it for time setting.
                </Typography>
                {selectedDate && (
                  <Box display="flex" gap={1}>
                    <Button
                      variant="contained"
                      onClick={handleShuffleSubmit}
                      disabled={startTime >= endTime}
                      startIcon={<AccessTime />}
                      size="small"
                    >
                      Apply Time Range
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setSelectedDate('');
                        setStartTime('09:00');
                        setEndTime('17:00');
                        setShuffleReason('');
                      }}
                      size="small"
                    >
                      Clear
                    </Button>
                  </Box>
                )}
              </Grid>
            </Grid>
          </Box>
        </Collapse>
        
        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {shuffleMode 
                ? "Time Setting Mode: Click on any day to select it for custom time range setting."
                : "Availability Mode: Click on any day to toggle its availability. Green = available, Red = unavailable, Gray = default schedule."
              }
            </Typography>
            
            <Grid container spacing={1} sx={{ 
              borderRadius: 2, 
              boxShadow: 2, 
              background: shuffleMode ? '#e3f2fd' : '#f8fafc', 
              p: 2,
              border: shuffleMode ? '2px solid #2196f3' : 'none'
            }}>
              {/* Day-of-week headers */}
              {weekDays.map((wd) => (
                <Grid item xs={1.7} key={wd}>
                  <Box textAlign="center" fontWeight="bold" sx={{ bgcolor: '#e0e7ef', borderRadius: 1, py: 1, letterSpacing: 1 }}>
                    {wd}
                  </Box>
                </Grid>
              ))}
              {/* Empty cells for first week if month doesn't start on Sunday */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <Grid item xs={1.7} key={`empty-${i}`} />
              ))}
              {/* Calendar days */}
              {days.map(({ dateString, day }, index) => {
                const status = getAvailabilityStatus(dateString);
                const todayString = getTodayString();
                const isPast = dateString < todayString;
                const isToday = dateString === todayString;
                const isUnavailable = status === 'unavailable';
                const isSelected = selectedDate === dateString;
                
                // Check if this date has time override
                const hasTimeOverrideFlag = hasTimeOverride(dateString);
                
                return (
                  <Grid item xs={1.7} key={dateString}>
                    <Box position="relative">
                      <Tooltip 
                        title={
                          shuffleMode 
                            ? `Click to select for time setting (${dateString})${hasTimeOverrideFlag ? ' - Has custom time' : ''}`
                            : `${isUnavailable ? 'Click to make available' : isPast ? '' : 'Click to make unavailable'} (${dateString})${hasTimeOverrideFlag ? ' - Has custom time' : ''}`
                        } 
                        arrow 
                        disableHoverListener={isPast}
                      >
                        <span>
                          <Button
                            fullWidth
                            variant={isToday ? 'contained' : 'outlined'}
                            onClick={() => {
                              if (!isPast && !saving) {
                                if (shuffleMode) {
                                  handleDateSelect(dateString);
                                } else {
                                  toggleDay(dateString);
                                }
                              }
                            }}
                            disabled={isPast || saving}
                            sx={{
                              minHeight: 44,
                              borderRadius: 2,
                              fontWeight: isToday ? 700 : 500,
                              backgroundColor:
                                isSelected && shuffleMode ? 'primary.light' :
                                isUnavailable ? 'error.light' :
                                isToday ? 'primary.light' :
                                'grey.100',
                              color:
                                isSelected && shuffleMode ? 'primary.contrastText' :
                                isUnavailable ? 'error.contrastText' :
                                isToday ? 'primary.contrastText' :
                                'text.primary',
                              border: isToday ? '2px solid #1976d2' : 
                                     isSelected && shuffleMode ? '2px solid #1976d2' : undefined,
                              boxShadow: isToday || (isSelected && shuffleMode) ? 2 : 0,
                              '&:hover': {
                                backgroundColor:
                                  isSelected && shuffleMode ? 'primary.main' :
                                  isUnavailable ? 'error.main' :
                                  isToday ? 'primary.main' :
                                  'grey.200',
                              },
                              opacity: isPast ? 0.5 : 1,
                              transition: 'all 0.15s',
                            }}
                          >
                            {day}
                          </Button>
                        </span>
                      </Tooltip>
                      {isUnavailable && (
                        <Box position="absolute" top={6} right={6} bgcolor="error.main" color="#fff" px={0.5} py={0.1} borderRadius={1} fontSize={10} zIndex={2} boxShadow={1}>
                          Unavailable
                        </Box>
                      )}
                      {hasTimeOverrideFlag && (
                        <Box position="absolute" top={6} right={6} bgcolor="warning.main" color="#fff" px={0.5} py={0.1} borderRadius={1} fontSize={10} zIndex={2} boxShadow={1}>
                          <AccessTime sx={{ fontSize: 10 }} />
                        </Box>
                      )}
                      {isToday && !hasTimeOverrideFlag && (
                        <Box position="absolute" top={6} left={6} bgcolor="primary.main" color="#fff" px={0.5} py={0.1} borderRadius={1} fontSize={10} zIndex={2} boxShadow={1}>
                          Today
                        </Box>
                      )}
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
            
            <Box mt={3} display="flex" gap={2} flexWrap="wrap">
              <Box display="flex" alignItems="center" gap={1}>
                <Box width={20} height={20} bgcolor="success.light" borderRadius={1} />
                <Typography variant="body2">Available Override</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Box width={20} height={20} bgcolor="error.light" borderRadius={1} />
                <Typography variant="body2">Unavailable</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Box width={20} height={20} bgcolor="warning.main" borderRadius={1} display="flex" alignItems="center" justifyContent="center">
                  <AccessTime sx={{ fontSize: 12, color: 'white' }} />
                </Box>
                <Typography variant="body2">Custom Time Range</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Box width={20} height={20} bgcolor="grey.100" borderRadius={1} />
                <Typography variant="body2">Default Schedule</Typography>
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button onClick={handleSave} disabled={!getChanges().length || saving} variant="contained" color="primary">
          {saving ? <CircularProgress size={18} /> : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
