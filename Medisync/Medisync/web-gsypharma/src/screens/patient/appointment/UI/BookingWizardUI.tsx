import React, { useState } from 'react';
import { 
  Dialog, DialogTitle, Box, Stack, Typography, Stepper, Step, StepLabel, 
  DialogContent, Grid, TextField, Button, Chip, Avatar, Divider, Fade,
  DialogActions, IconButton, Tooltip, MenuItem
} from '@mui/material';
import { Search, Filter, Sparkles, MapPin, Clock, Video, CheckCircle, ChevronRight, ChevronLeft, X } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';
import { SPECIALTIES, type Doctor } from '../brain/appointment-core';
import { DoctorPreviewModal } from './DoctorPreviewModal';

interface Props {
  open: boolean;
  onClose: () => void;
  bookingStep: number;
  handleNextStep: () => void;
  handleBackStep: () => void;
  bookingForm: any;
  setBookingForm: (form: any) => void;
  isDark: boolean;
  previewDoctor: Doctor | null;
  setPreviewDoctor: (doc: Doctor | null) => void;
  onBook: (formData: any) => void;
  doctors: Doctor[];
  appointments: any[];
  rescheduleId?: string | null;
  setBookingStep: (step: number) => void;
}

export const BookingWizardUI: React.FC<Props> = ({ 
  open, onClose, bookingStep, handleNextStep, handleBackStep, 
  bookingForm, setBookingForm, isDark,
  previewDoctor, setPreviewDoctor, onBook, doctors = [],
  appointments = [],
  rescheduleId = null,
  setBookingStep
}) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  // Calendar view state (separate from selected date)
  const [calViewMonth, setCalViewMonth] = useState(new Date().getMonth());
  const [calViewYear, setCalViewYear] = useState(new Date().getFullYear());
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const selectedDoctor = doctors.find(d => d.id === bookingForm.doctorId);
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      slots={{ transition: Fade }}
      slotProps={{
        paper: {
          sx: { 
            ...glassStyle, 
            borderRadius: 6, 
            backgroundImage: 'none', 
            overflow: 'hidden',
            minHeight: { md: '750px' } 
          }
        }
      }}>
      
      {/* --- HEADER --- */}
      <DialogTitle sx={{ p: 0 }}>
        <Box sx={{ 
          p: 4, pb: 2, borderBottom: `1px solid ${subtle(0.06)}`, 
          bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)',
          position: 'relative'
        }}>
          <IconButton 
            onClick={onClose}
            sx={{ position: 'absolute', top: 16, right: 16, color: 'text.secondary' }}>
            <X size={20} />
          </IconButton>

          <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 3 }}>
            <Box>
              <Typography component="span" variant="h5" sx={{ fontWeight: 900, fontSize: '1.75rem', color: 'text.primary', letterSpacing: -0.5, display: 'block' }}>
                {rescheduleId ? 'Reschedule Clinic Session' : 'Book Appointment'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontWeight: 500 }}>
                {rescheduleId ? `Adjusting your clinical session details for ENCOUNTER ID: ${rescheduleId.substring(0,8).toUpperCase()}` : 'Secure your clinical session with GSY Pharma specialists.'}
              </Typography>
            </Box>
            <Box sx={{ width: { xs: '100%', md: 400 } }}>
              <Stepper activeStep={bookingStep} alternativeLabel sx={{ '& .MuiStepLabel-label': { fontWeight: 700, fontSize: '0.7rem' } }}>
                {['Specialist', 'New Schedule', 'Confirmation'].map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Box>
          </Stack>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        
        {/* STEP 0: SPECIALIST SELECTION */}
        {bookingStep === 0 && (
          <Stack direction={{ xs: 'column', md: 'row' }} sx={{ flex: 1, minHeight: 0 }}>
            {/* Left Box: Search & List */}
            <Box sx={{ flex: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', borderRight: { md: `1px solid ${subtle(0.06)}` }, p: 4, overflow: 'hidden' }}>
              <Stack spacing={3} sx={{ height: '100%' }}>
                <Stack direction="row" spacing={2}>
                  <TextField
                    fullWidth
                    placeholder="Search by name, specialty, or clinic..."
                    slotProps={{ 
                      input: {
                        startAdornment: <Search size={20} style={{ marginRight: 12, opacity: 0.5 }} />,
                        sx: { borderRadius: 3, bgcolor: subtle(0.04), border: 'none' } 
                      }
                    }}
                  />
                  <Button variant="outlined" startIcon={<Filter size={18} />} sx={{ borderRadius: 3, px: 3, borderColor: subtle(0.1) }}>Filters</Button>
                </Stack>

                <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, '&::-webkit-scrollbar': { display: 'none' } }}>
                  {SPECIALTIES.map(s => (
                    <Chip
                      key={s} label={s} clickable
                      sx={{ borderRadius: 2, fontWeight: 700, bgcolor: s === 'All' ? 'primary.main' : subtle(0.04), color: s === 'All' ? '#fff' : 'text.primary' }}
                    />
                  ))}
                </Box>

                <Box sx={{ flex: 1, overflowY: 'auto', pr: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: 2 } }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 3 }}>
                    {doctors.map(doc => {
                      const isSelected = bookingForm.doctorId === doc.id;
                      return (
                        <Box key={doc.id}>
                          <Box
                            onClick={() => setBookingForm({ ...bookingForm, doctorId: doc.id })}
                            sx={{
                              p: 3, borderRadius: 5, cursor: 'pointer', height: '100%', position: 'relative',
                              bgcolor: isSelected ? 'rgba(59,130,246,0.06)' : subtle(0.02),
                              border: `2px solid ${isSelected ? '#3b82f6' : 'transparent'}`,
                              transition: 'all 0.3s ease',
                              '&:hover': { transform: 'translateY(-4px)', bgcolor: isSelected ? 'rgba(59,130,246,0.08)' : subtle(0.04) }
                            }}>
                            {isSelected && <Box sx={{ position: 'absolute', top: 12, right: 12, color: 'primary.main' }}><CheckCircle size={20} /></Box>}
                            <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
                              <Avatar src={doc.avatar} sx={{ width: 80, height: 80, mb: 1 }} />
                              <Box>
                                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{doc.name}</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{doc.specialization}</Typography>
                              </Box>
                            </Stack>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              </Stack>
            </Box>

            {/* Right Box: Side Preview */}
            <Box sx={{ flex: { xs: 1, md: 1 }, p: 4, bgcolor: subtle(0.01), display: 'flex', flexDirection: 'column', minWidth: { md: 300 } }}>
              {selectedDoctor ? (
                <Fade in>
                  <Stack spacing={4}>
                    <Box sx={{ textAlign: 'center' }}>
                      <Avatar src={selectedDoctor.avatar} sx={{ width: 120, height: 120, mx: 'auto', mb: 2, boxShadow: '0 12px 32px rgba(0,0,0,0.1)' }} />
                      <Typography variant="h5" sx={{ fontWeight: 900 }}>{selectedDoctor.name}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{selectedDoctor.specialization}</Typography>
                    </Box>
                    <Box sx={{ p: 2, borderRadius: 3, bgcolor: subtle(0.03), border: `1px dashed ${subtle(0.1)}` }}>
                       <Typography variant="body2" sx={{ lineHeight: 1.6, color: 'text.secondary' }}>{selectedDoctor.bio}</Typography>
                    </Box>
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <MapPin size={18} color="#3b82f6" />
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedDoctor.location}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Clock size={18} color="#10b981" />
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>Next: {selectedDoctor.nextSlot}</Typography>
                      </Box>
                    </Stack>
                  </Stack>
                </Fade>
              ) : (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                   <Typography variant="body2" sx={{ color: 'text.secondary', opacity: 0.5 }}>Select a specialist to view details</Typography>
                </Box>
              )}
            </Box>
          </Stack>
        )}

        {/* STEP 1: DATE SELECTION (Calendar View) */}
        {bookingStep === 1 && (() => {
          const today = new Date();
          const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
          const firstDayOfWeek = new Date(calViewYear, calViewMonth, 1).getDay();

          const goMonth = (dir: number) => {
            let nm = calViewMonth + dir;
            let ny = calViewYear;
            if (nm < 0) { nm = 11; ny--; }
            if (nm > 11) { nm = 0; ny++; }
            setCalViewMonth(nm);
            setCalViewYear(ny);
          };

          const selectDay = (day: number) => {
            const sel = `${calViewYear}-${String(calViewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            setBookingForm({ ...bookingForm, date: sel });
          };

          const selectedDay = bookingForm.date ? Number(bookingForm.date.split('-')[2]) : -1;
          const selectedDateMonth = bookingForm.date ? Number(bookingForm.date.split('-')[1]) - 1 : -1;
          const selectedDateYear = bookingForm.date ? Number(bookingForm.date.split('-')[0]) : -1;

          return (
            <Box sx={{ p: { xs: 3, md: 6 }, flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
              <Box sx={{ maxWidth: 520, width: '100%' }}>
                <Typography variant="h5" sx={{ fontWeight: 900, mb: 4, textAlign: 'center' }}>Select Appointment Date</Typography>

                {/* Month/Year Navigation */}
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <IconButton onClick={() => goMonth(-1)} sx={{ bgcolor: subtle(0.04) }}>
                    <ChevronLeft size={20} />
                  </IconButton>

                  {showMonthPicker ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <TextField
                        select size="small" value={calViewMonth}
                        onChange={(e) => { setCalViewMonth(Number(e.target.value)); setShowMonthPicker(false); }}
                        sx={{ minWidth: 130, '& .MuiOutlinedInput-root': { borderRadius: 2, fontWeight: 700, fontSize: '0.85rem' } }}
                      >
                        {monthNames.map((m, i) => <MenuItem key={m} value={i}>{m}</MenuItem>)}
                      </TextField>
                      <TextField
                        select size="small" value={calViewYear}
                        onChange={(e) => { setCalViewYear(Number(e.target.value)); setShowMonthPicker(false); }}
                        sx={{ minWidth: 90, '& .MuiOutlinedInput-root': { borderRadius: 2, fontWeight: 700, fontSize: '0.85rem' } }}
                      >
                        {[2024, 2025, 2026, 2027, 2028].map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                      </TextField>
                    </Stack>
                  ) : (
                    <Typography
                      variant="h6"
                      onClick={() => setShowMonthPicker(true)}
                      sx={{ fontWeight: 900, cursor: 'pointer', '&:hover': { color: 'primary.main' }, transition: 'color 0.2s' }}
                    >
                      {monthNames[calViewMonth]} {calViewYear}
                    </Typography>
                  )}

                  <IconButton onClick={() => goMonth(1)} sx={{ bgcolor: subtle(0.04) }}>
                    <ChevronRight size={20} />
                  </IconButton>
                </Stack>

                {/* Weekday Headers */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mb: 1 }}>
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => (
                    <Typography key={w} variant="caption" sx={{ textAlign: 'center', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1, fontSize: '0.65rem' }}>
                      {w}
                    </Typography>
                  ))}
                </Box>

                {/* Calendar Grid */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
                  {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                    <Box key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const isToday = day === today.getDate() && calViewMonth === today.getMonth() && calViewYear === today.getFullYear();
                    const isPast = new Date(calViewYear, calViewMonth, day) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
                    const isSelected = day === selectedDay && calViewMonth === selectedDateMonth && calViewYear === selectedDateYear;

                    const formattedD = String(day).padStart(2, '0');
                    const formattedM = String(calViewMonth + 1).padStart(2, '0');
                    const dateStr = `${calViewYear}-${formattedM}-${formattedD}`;
                    
                    const hasConflict = appointments.some(a => 
                      a.date === dateStr && 
                      a.id !== rescheduleId &&
                      !['CANCELLED', 'REJECTED'].includes(a.status)
                    );

                    return (
                      <Tooltip key={day} title={hasConflict ? "ALREADY SCHEDULED" : ""} arrow>
                        <Box
                          onClick={() => !isPast && selectDay(day)}
                          sx={{
                            py: 1.5,
                            borderRadius: 3,
                            textAlign: 'center',
                            cursor: isPast ? 'not-allowed' : 'pointer',
                            opacity: isPast ? 0.3 : 1,
                            position: 'relative',
                            fontWeight: 800,
                            fontSize: '0.95rem',
                            bgcolor: isSelected ? 'primary.main' : isToday ? 'rgba(59,130,246,0.08)' : (hasConflict ? 'rgba(139, 92, 246, 0.05)' : 'transparent'),
                            color: isSelected ? '#fff' : isToday ? 'primary.main' : (hasConflict ? '#8b5cf6' : 'text.primary'),
                            border: isToday && !isSelected ? '2px solid' : (hasConflict && !isSelected ? '1px dashed rgba(139, 92, 246, 0.4)' : '2px solid transparent'),
                            borderColor: isToday && !isSelected ? 'primary.main' : (hasConflict && !isSelected ? 'rgba(139, 92, 246, 0.4)' : 'transparent'),
                            transition: 'all 0.2s ease',
                            '&:hover': !isPast ? {
                              bgcolor: isSelected ? 'primary.dark' : (hasConflict ? 'rgba(139, 92, 246, 0.1)' : subtle(0.06)),
                              transform: 'scale(1.1)',
                            } : {},
                          }}
                        >
                          {day}
                          {hasConflict && !isSelected && (
                            <Box 
                              sx={{ 
                                position: 'absolute', 
                                bottom: 4, 
                                left: '50%', 
                                transform: 'translateX(-50%)',
                                width: 4, height: 4, 
                                borderRadius: '50%', 
                                bgcolor: '#8b5cf6',
                                boxShadow: '0 0 8px #8b5cf6'
                              }} 
                            />
                          )}
                        </Box>
                      </Tooltip>
                    );
                  })}
                </Box>

                {/* Selected Date Display */}
                {bookingForm.date && (
                  <Box sx={{ mt: 4, p: 2.5, borderRadius: 4, bgcolor: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5 }}>Selected Date</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: 'primary.main' }}>
                      {new Date(bookingForm.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          );
        })()}

        {/* STEP 2: CONFIRMATION */}
        {bookingStep === 2 && (
          <Box sx={{ p: 6, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack spacing={4} sx={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
               <Box sx={{ p: 4, borderRadius: 6, bgcolor: subtle(0.03), border: `1px solid ${subtle(0.06)}` }}>
                 <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main', mb: 2 }}>BOOKING SUMMARY</Typography>
                 <Stack spacing={3}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Avatar src={selectedDoctor?.avatar} />
                      <Box sx={{ textAlign: 'left' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedDoctor?.name}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>{selectedDoctor?.specialization}</Typography>
                      </Box>
                    </Stack>
                    <Divider sx={{ borderStyle: 'dashed' }} />
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                       <Typography variant="body2" sx={{ fontWeight: 700 }}>Appointment Date</Typography>
                       <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 900 }}>
                         {bookingForm.date ? new Date(bookingForm.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }) : 'Not selected'}
                       </Typography>
                    </Stack>
                    <TextField 
                      fullWidth multiline rows={3} label="Reason for Visit" 
                      value={bookingForm.reason} onChange={(e) => setBookingForm({...bookingForm, reason: e.target.value})}
                      slotProps={{
                        input: { sx: { borderRadius: 3 } }
                      }}
                    />
                 </Stack>
               </Box>
            </Stack>
          </Box>
        )}
      </DialogContent>

      {/* --- ACTIONS --- */}
      <DialogActions sx={{ p: 4, pt: 2, borderTop: `1px solid ${subtle(0.06)}`, bgcolor: subtle(0.01) }}>
        <Button onClick={onClose} sx={{ color: 'text.secondary', fontWeight: 800 }}>Cancel</Button>
        <Box sx={{ flex: 1 }} />
        {bookingStep > 0 && (
          <Button startIcon={<ChevronLeft size={18} />} onClick={handleBackStep} sx={{ fontWeight: 800 }}>Back</Button>
        )}
        <Button 
          variant="contained" 
          disabled={(bookingStep === 0 && !bookingForm.doctorId) || (bookingStep === 1 && !bookingForm.date)}
          onClick={bookingStep === 2 ? () => onBook(bookingForm) : handleNextStep}
          endIcon={bookingStep < 2 ? <ChevronRight size={18} /> : <CheckCircle size={18} />}
          sx={{ py: 1.5, px: 6, borderRadius: 3, fontWeight: 900, ml: 2 }}>
          {bookingStep === 2 ? (rescheduleId ? 'Confirm Reschedule' : 'Confirm Booking') : 'Next Step'}
        </Button>
      </DialogActions>

      {/* Specialist Profile Preview Overlay */}
      <DoctorPreviewModal 
        doc={previewDoctor} 
        open={!!previewDoctor} 
        onClose={() => setPreviewDoctor(null)} 
        onSelect={() => { 
          if(previewDoctor) setBookingForm({ ...bookingForm, doctorId: previewDoctor.id });
          setPreviewDoctor(null);
        }}
      />
    </Dialog>
  );
};
