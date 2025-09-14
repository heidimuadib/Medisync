import React from 'react';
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
  Tooltip
} from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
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
    getChanges,
    handleSave,
    handlePrevMonth,
    handleNextMonth,
    getTodayString,
    
    // Setters
    setError
  } = useAvailabilityManagement({ doctorId, isOpen: open });


  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">
            Manage Availability - {doctorName}
          </Typography>
          <Box display="flex" alignItems="center" gap={1}>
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
        
        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Click on any day to toggle its availability. Green = available, Red = unavailable, Gray = default schedule.
            </Typography>
            
            <Grid container spacing={1} sx={{ borderRadius: 2, boxShadow: 2, background: '#f8fafc', p: 2 }}>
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
                
                return (
                  <Grid item xs={1.7} key={dateString}>
                    <Box position="relative">
                      <Tooltip title={`${isUnavailable ? 'Click to make available' : isPast ? '' : 'Click to make unavailable'} (${dateString})`} arrow disableHoverListener={isPast}>
                        <span>
                          <Button
                            fullWidth
                            variant={isToday ? 'contained' : 'outlined'}
                            onClick={() => {
                              if (!isPast && !saving) toggleDay(dateString);
                            }}
                            disabled={isPast || saving}
                            sx={{
                              minHeight: 44,
                              borderRadius: 2,
                              fontWeight: isToday ? 700 : 500,
                              backgroundColor:
                                isUnavailable ? 'error.light' :
                                isToday ? 'primary.light' :
                                'grey.100',
                              color:
                                isUnavailable ? 'error.contrastText' :
                                isToday ? 'primary.contrastText' :
                                'text.primary',
                              border: isToday ? '2px solid #1976d2' : undefined,
                              boxShadow: isToday ? 2 : 0,
                              '&:hover': {
                                backgroundColor:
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
                      {isToday && (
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
