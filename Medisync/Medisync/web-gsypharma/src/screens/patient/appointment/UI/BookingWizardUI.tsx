import React from 'react';
import { 
  Dialog, DialogTitle, Box, Stack, Typography, Stepper, Step, StepLabel, 
  DialogContent, Grid, TextField, Button, Chip, Avatar, Divider, Fade,
  DialogActions, IconButton, Tooltip, MenuItem
} from '@mui/material';
import { Search, Filter, Sparkles, MapPin, Clock, Video, CheckCircle, ChevronRight, ChevronLeft, X } from 'lucide-react';
import { getGlassStyle, getSubtle } from './glassStyles.tsx';
import { MOCK_DOCTORS, SPECIALTIES, type Doctor } from '../brain/appointment-core';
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
}

export const BookingWizardUI: React.FC<Props> = ({ 
  open, onClose, bookingStep, handleNextStep, handleBackStep, 
  bookingForm, setBookingForm, isDark,
  previewDoctor, setPreviewDoctor, onBook
}) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  const selectedDoctor = MOCK_DOCTORS.find(d => d.id === bookingForm.doctorId);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      TransitionComponent={Fade}
      PaperProps={{
        sx: { 
          ...glassStyle, 
          borderRadius: 6, 
          backgroundImage: 'none', 
          overflow: 'hidden',
          minHeight: { md: '750px' } 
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
              <Typography variant="h5" sx={{ fontWeight: 900, fontSize: '1.75rem', color: 'text.primary', letterSpacing: -0.5 }}>Book Appointment</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontWeight: 500 }}>Secure your clinical session with GSY Pharma specialists.</Typography>
            </Box>
            <Box sx={{ width: { xs: '100%', md: 400 } }}>
              <Stepper activeStep={bookingStep} alternativeLabel sx={{ '& .MuiStepLabel-label': { fontWeight: 700, fontSize: '0.7rem' } }}>
                {['Specialist', 'Schedule', 'Confirm'].map((label) => (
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
          <Grid container sx={{ flex: 1, minHeight: 0 }}>
            <Grid xs={12} md={9} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRight: `1px solid ${subtle(0.06)}`, p: 4 }}>
              <Stack spacing={3} sx={{ height: '100%' }}>
                <Stack direction="row" spacing={2}>
                  <TextField
                    fullWidth
                    placeholder="Search by name, specialty, or clinic..."
                    InputProps={{ 
                      startAdornment: <Search size={20} style={{ marginRight: 12, opacity: 0.5 }} />,
                      sx: { borderRadius: 3, bgcolor: subtle(0.04), border: 'none' } 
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
                  <Grid container spacing={3}>
                    {MOCK_DOCTORS.map(doc => {
                      const isSelected = bookingForm.doctorId === doc.id;
                      return (
                        <Grid xs={12} sm={6} md={4} key={doc.id}>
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
                              <Button 
                                size="small" variant="text" onClick={(e) => { e.stopPropagation(); setPreviewDoctor(doc); }}
                                sx={{ fontWeight: 800, fontSize: '0.7rem' }}>
                                View Profile
                              </Button>
                            </Stack>
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Box>
              </Stack>
            </Grid>

            {/* Side Preview */}
            <Grid xs={12} md={3} sx={{ p: 4, bgcolor: subtle(0.01), display: 'flex', flexDirection: 'column' }}>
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
            </Grid>
          </Grid>
        )}

        {/* STEP 1: SCHEDULE SELECTION */}
        {bookingStep === 1 && (
           <Box sx={{ p: 6, flex: 1, overflowY: 'auto' }}>
            <Grid container spacing={6} sx={{ maxWidth: 1000, mx: 'auto' }}>
              <Grid xs={12} md={5}>
                <Typography variant="h5" sx={{ fontWeight: 900, mb: 3 }}>Select Date</Typography>
                <TextField 
                  fullWidth type="date" value={bookingForm.date}
                  onChange={(e) => setBookingForm({...bookingForm, date: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 4, bgcolor: subtle(0.02) } }}
                />
              </Grid>
              <Grid xs={12} md={7}>
                <Typography variant="h5" sx={{ fontWeight: 900, mb: 3 }}>Available Slots</Typography>
                <Grid container spacing={2}>
                  {['09:00 AM', '10:30 AM', '11:15 AM', '02:00 PM', '03:45 PM', '04:30 PM'].map(slot => (
                    <Grid xs={6} sm={4} key={slot}>
                      <Button 
                        fullWidth variant={bookingForm.time === slot ? 'contained' : 'outlined'}
                        onClick={() => setBookingForm({...bookingForm, time: slot})}
                        sx={{ py: 2, borderRadius: 3, fontWeight: 800, borderColor: subtle(0.1) }}>
                        {slot}
                      </Button>
                    </Grid>
                  ))}
                </Grid>
              </Grid>
            </Grid>
           </Box>
        )}

        {/* STEP 2: CONFIRMATION */}
        {bookingStep === 2 && (
          <Box sx={{ p: 6, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Stack spacing={4} sx={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
               <Box sx={{ p: 4, borderRadius: 6, bgcolor: subtle(0.03), border: `1px solid ${subtle(0.06)}` }}>
                 <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main', mb: 2 }}>BOOKING SUMMARY</Typography>
                 <Stack spacing={3}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Avatar src={selectedDoctor?.avatar} />
                      <Box textAlign="left">
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedDoctor?.name}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>{selectedDoctor?.specialization}</Typography>
                      </Box>
                    </Stack>
                    <Divider sx={{ borderStyle: 'dashed' }} />
                    <Stack direction="row" justifyContent="space-between">
                       <Typography variant="body2" sx={{ fontWeight: 700 }}>Date & Time</Typography>
                       <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 900 }}>{bookingForm.date} • {bookingForm.time}</Typography>
                    </Stack>
                    <TextField 
                      fullWidth multiline rows={3} label="Reason for Visit" 
                      value={bookingForm.reason} onChange={(e) => setBookingForm({...bookingForm, reason: e.target.value})}
                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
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
          disabled={bookingStep === 0 && !bookingForm.doctorId || bookingStep === 1 && (!bookingForm.date || !bookingForm.time)}
          onClick={bookingStep === 2 ? () => onBook(bookingForm) : handleNextStep}
          endIcon={bookingStep < 2 ? <ChevronRight size={18} /> : <CheckCircle size={18} />}
          sx={{ py: 1.5, px: 6, borderRadius: 3, fontWeight: 900, ml: 2 }}>
          {bookingStep === 2 ? 'Confirm Booking' : 'Next Step'}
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
