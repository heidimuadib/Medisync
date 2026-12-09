import React, { useState } from 'react';
import {
  Dialog, DialogTitle, Box, Stack, Typography,
  DialogContent, TextField, Button, Chip, Avatar, Divider,
  DialogActions, IconButton, MenuItem
} from '@mui/material';
import { Search, MapPin, CheckCircle, ChevronRight, ChevronLeft, X } from 'lucide-react';
import { panelSx, subtle } from './panelStyles';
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

const STEP_LABELS = [
  'Step 1 of 3 — Choose a doctor',
  'Step 2 of 3 — Choose a date',
  'Step 3 of 3 — Confirm your booking',
];

/**
 * Booking wizard (spec §4.7): same 3 steps in the same order with the same
 * validation, as a plain white dialog. Doctor options and calendar days
 * are real buttons, so the flow completes keyboard-only. Validation
 * errors are named inline errors, not a disabled button.
 */
export const BookingWizardUI: React.FC<Props> = ({
  open, onClose, bookingStep, handleNextStep, handleBackStep,
  bookingForm, setBookingForm,
  previewDoctor, setPreviewDoctor, onBook, doctors = [],
  appointments = [],
  rescheduleId = null,
}) => {
  const subtleFn = (o: number) => subtle(o);

  // Calendar view state (separate from selected date)
  const [calViewMonth, setCalViewMonth] = useState(new Date().getMonth());
  const [calViewYear, setCalViewYear] = useState(new Date().getFullYear());
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [stepError, setStepError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');

  const selectedDoctor = doctors.find(d => d.id === bookingForm.doctorId);
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  const visibleDoctors = doctors.filter(doc => {
    const matchesSearch = !searchQuery.trim() ||
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSpecialty = selectedSpecialty === 'All' || doc.specialization === selectedSpecialty;
    return matchesSearch && matchesSpecialty;
  });

  const handleNextClick = () => {
    if (bookingStep === 0 && !bookingForm.doctorId) {
      setStepError('Choose a doctor to continue.');
      return;
    }
    if (bookingStep === 1 && !bookingForm.date) {
      setStepError('Choose a date to continue.');
      return;
    }
    setStepError('');
    if (bookingStep === 2) {
      onBook(bookingForm);
    } else {
      handleNextStep();
    }
  };

  const selectDoctor = (doctorId: string) => {
    setStepError('');
    setBookingForm({ ...bookingForm, doctorId });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            ...panelSx,
            overflow: 'hidden',
            minHeight: { md: '750px' }
          }
        }
      }}>

      {/* --- HEADER --- */}
      <DialogTitle sx={{ p: 0 }}>
        <Box sx={{
          p: 4, pb: 2, borderBottom: `1px solid ${subtleFn(0.06)}`,
          bgcolor: '#ffffff',
          position: 'relative'
        }}>
          <IconButton
            onClick={onClose}
            aria-label="Close"
            sx={{ position: 'absolute', top: 16, right: 16, color: 'text.secondary' }}>
            <X size={20} />
          </IconButton>

          <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 3 }}>
            <Box>
              <Typography component="span" variant="h5" sx={{ fontWeight: 700, fontSize: '1.75rem', color: '#0f172a', display: 'block' }}>
                {rescheduleId ? 'Reschedule appointment' : 'Book appointment'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontWeight: 400 }}>
                {rescheduleId ? `Changing your appointment ${rescheduleId.substring(0, 8).toUpperCase()}` : 'Choose a doctor, pick a date, and confirm.'}
              </Typography>
              <Typography variant="body2" sx={{ color: '#0f172a', mt: 1, fontWeight: 700 }}>
                {STEP_LABELS[bookingStep]}
              </Typography>
            </Box>
          </Stack>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* STEP 0: SPECIALIST SELECTION */}
        {bookingStep === 0 && (
          <Stack direction={{ xs: 'column', md: 'row' }} sx={{ flex: 1, minHeight: 0 }}>
            {/* Left Box: Search & List */}
            <Box sx={{ flex: { xs: 1, md: 3 }, display: 'flex', flexDirection: 'column', borderRight: { md: `1px solid ${subtleFn(0.06)}` }, p: 4, overflow: 'hidden' }}>
              <Stack spacing={3} sx={{ height: '100%' }}>
                <TextField
                  fullWidth
                  label="Search by name or specialty"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: <Search size={20} style={{ marginRight: 12, opacity: 0.5 }} />,
                      sx: { borderRadius: '6px', bgcolor: '#f8fafc', border: 'none' }
                    }
                  }}
                />

                <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, '&::-webkit-scrollbar': { display: 'none' } }}>
                  {SPECIALTIES.map(s => (
                    <Chip
                      key={s} label={s} clickable
                      onClick={() => setSelectedSpecialty(s)}
                      sx={{ borderRadius: '6px', fontWeight: 700, bgcolor: s === selectedSpecialty ? 'primary.main' : '#f8fafc', color: s === selectedSpecialty ? '#fff' : 'text.primary' }}
                    />
                  ))}
                </Box>

                <Box sx={{ flex: 1, overflowY: 'auto', pr: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: subtleFn(0.1), borderRadius: '6px' } }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 3 }}>
                    {visibleDoctors.map(doc => {
                      const isSelected = bookingForm.doctorId === doc.id;
                      return (
                        <Box key={doc.id}>
                          <Box
                            component="button"
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectDoctor(doc.id)}
                            sx={{
                              p: 3, borderRadius: '6px', cursor: 'pointer', height: '100%', width: '100%', position: 'relative',
                              bgcolor: isSelected ? 'rgba(59,130,246,0.06)' : '#ffffff',
                              border: `2px solid ${isSelected ? '#3b82f6' : '#e2e8f0'}`,
                              color: '#0f172a',
                              fontFamily: 'inherit',
                              textAlign: 'center',
                              '&:hover': { bgcolor: isSelected ? 'rgba(59,130,246,0.08)' : '#f8fafc' }
                            }}>
                            {isSelected && <Box sx={{ position: 'absolute', top: 12, right: 12, color: 'primary.main' }}><CheckCircle size={20} /></Box>}
                            <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
                              <Avatar src={doc.avatar} sx={{ width: 80, height: 80, mb: 1 }} />
                              <Box>
                                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{doc.name}</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 400 }}>{doc.specialization}</Typography>
                              </Box>
                            </Stack>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                  {visibleDoctors.length === 0 && (
                    <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                      No doctors match your search.
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Box>

            {/* Right Box: Side Preview */}
            <Box sx={{ flex: { xs: 1, md: 1 }, p: 4, bgcolor: '#f8fafc', display: 'flex', flexDirection: 'column', minWidth: { md: 300 } }}>
              {selectedDoctor ? (
                <Stack spacing={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Avatar src={selectedDoctor.avatar} sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }} />
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>{selectedDoctor.name}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 400 }}>{selectedDoctor.specialization}</Typography>
                  </Box>
                  {selectedDoctor.bio && (
                    <Box sx={{ p: 2, borderRadius: '6px', bgcolor: '#ffffff', border: `1px dashed ${subtleFn(0.1)}` }}>
                       <Typography variant="body2" sx={{ lineHeight: 1.6, color: 'text.secondary' }}>{selectedDoctor.bio}</Typography>
                    </Box>
                  )}
                  {selectedDoctor.location && (
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <MapPin size={18} color="#3b82f6" />
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedDoctor.location}</Typography>
                      </Box>
                    </Stack>
                  )}
                </Stack>
              ) : (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                   <Typography variant="body2" sx={{ color: 'text.secondary' }}>Select a doctor to view details</Typography>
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
            setStepError('');
            setBookingForm({ ...bookingForm, date: sel });
          };

          const selectedDay = bookingForm.date ? Number(bookingForm.date.split('-')[2]) : -1;
          const selectedDateMonth = bookingForm.date ? Number(bookingForm.date.split('-')[1]) - 1 : -1;
          const selectedDateYear = bookingForm.date ? Number(bookingForm.date.split('-')[0]) : -1;

          return (
            <Box sx={{ p: { xs: 3, md: 6 }, flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
              <Box sx={{ maxWidth: 520, width: '100%' }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 4, textAlign: 'center', color: '#0f172a' }}>Select appointment date</Typography>

                {/* Month/Year Navigation */}
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <IconButton onClick={() => goMonth(-1)} aria-label="Previous month" sx={{ bgcolor: '#f8fafc' }}>
                    <ChevronLeft size={20} />
                  </IconButton>

                  {showMonthPicker ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <TextField
                        select size="small" value={calViewMonth}
                        onChange={(e) => { setCalViewMonth(Number(e.target.value)); setShowMonthPicker(false); }}
                        sx={{ minWidth: 130, '& .MuiOutlinedInput-root': { borderRadius: '6px', fontWeight: 700, fontSize: '0.85rem' } }}
                      >
                        {monthNames.map((m, i) => <MenuItem key={m} value={i}>{m}</MenuItem>)}
                      </TextField>
                      <TextField
                        select size="small" value={calViewYear}
                        onChange={(e) => { setCalViewYear(Number(e.target.value)); setShowMonthPicker(false); }}
                        sx={{ minWidth: 90, '& .MuiOutlinedInput-root': { borderRadius: '6px', fontWeight: 700, fontSize: '0.85rem' } }}
                      >
                        {[2024, 2025, 2026, 2027, 2028].map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                      </TextField>
                    </Stack>
                  ) : (
                    <Typography
                      variant="h6"
                      onClick={() => setShowMonthPicker(true)}
                      sx={{ fontWeight: 700, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
                    >
                      {monthNames[calViewMonth]} {calViewYear}
                    </Typography>
                  )}

                  <IconButton onClick={() => goMonth(1)} aria-label="Next month" sx={{ bgcolor: '#f8fafc' }}>
                    <ChevronRight size={20} />
                  </IconButton>
                </Stack>

                {/* Weekday Headers */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mb: 1 }}>
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => (
                    <Typography key={w} variant="caption" sx={{ textAlign: 'center', fontWeight: 700, color: 'text.secondary', fontSize: '0.65rem' }}>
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
                      <Box
                        key={day}
                        component="button"
                        type="button"
                        disabled={isPast}
                        title={hasConflict ? 'Already scheduled' : undefined}
                        onClick={() => !isPast && selectDay(day)}
                        sx={{
                          py: 1.5,
                          borderRadius: '6px',
                          textAlign: 'center',
                          cursor: isPast ? 'not-allowed' : 'pointer',
                          opacity: isPast ? 0.3 : 1,
                          position: 'relative',
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          fontFamily: 'inherit',
                          bgcolor: isSelected ? 'primary.main' : isToday ? 'rgba(59,130,246,0.08)' : 'transparent',
                          color: isSelected ? '#fff' : isToday ? 'primary.main' : 'text.primary',
                          border: isToday && !isSelected ? '2px solid' : (hasConflict && !isSelected ? '1px dashed #94a3b8' : '2px solid transparent'),
                          borderColor: isToday && !isSelected ? 'primary.main' : (hasConflict && !isSelected ? '#94a3b8' : 'transparent'),
                          '&:hover': !isPast ? {
                            bgcolor: isSelected ? 'primary.dark' : '#f8fafc',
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
                              bgcolor: '#475569',
                            }}
                          />
                        )}
                      </Box>
                    );
                  })}
                </Box>

                {/* Selected Date Display */}
                {bookingForm.date && (
                  <Box sx={{ mt: 4, p: 2.5, borderRadius: '6px', bgcolor: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5 }}>Selected date</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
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
               <Box sx={{ p: 4, borderRadius: '6px', bgcolor: '#f8fafc', border: `1px solid ${subtleFn(0.06)}` }}>
                 <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>Booking summary</Typography>
                 <Stack spacing={3}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Avatar src={selectedDoctor?.avatar} />
                      <Box sx={{ textAlign: 'left' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{selectedDoctor?.name}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>{selectedDoctor?.specialization}</Typography>
                      </Box>
                    </Stack>
                    <Divider sx={{ borderStyle: 'dashed' }} />
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                       <Typography variant="body2" sx={{ fontWeight: 700 }}>Appointment date</Typography>
                       <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 700 }}>
                         {bookingForm.date ? new Date(bookingForm.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }) : 'Not selected'}
                       </Typography>
                    </Stack>
                    <TextField
                      fullWidth multiline rows={3} label="Reason for visit"
                      value={bookingForm.reason} onChange={(e) => setBookingForm({...bookingForm, reason: e.target.value})}
                      slotProps={{
                        input: { sx: { borderRadius: '6px' } }
                      }}
                    />
                 </Stack>
               </Box>
            </Stack>
          </Box>
        )}
      </DialogContent>

      {/* --- ACTIONS --- */}
      <DialogActions sx={{ p: 4, pt: 2, borderTop: `1px solid ${subtleFn(0.06)}`, bgcolor: '#ffffff', flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onClose} sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'none' }}>Cancel</Button>
        <Box sx={{ flex: 1 }} />
        {stepError && (
          <Typography role="alert" variant="body2" sx={{ color: 'error.main', fontWeight: 700, mr: 1 }}>
            {stepError}
          </Typography>
        )}
        {bookingStep > 0 && (
          <Button startIcon={<ChevronLeft size={18} />} onClick={handleBackStep} sx={{ fontWeight: 700, textTransform: 'none' }}>Back</Button>
        )}
        <Button
          variant="contained"
          onClick={handleNextClick}
          endIcon={bookingStep < 2 ? <ChevronRight size={18} /> : <CheckCircle size={18} />}
          sx={{ py: 1.5, px: 6, borderRadius: '6px', fontWeight: 700, ml: 2, textTransform: 'none', boxShadow: 'none' }}>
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
