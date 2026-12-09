import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Stack, CircularProgress,
  Button, TextField, InputAdornment, Avatar, Chip, Grid,
  MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
  useTheme, Divider, FormControl, Select
} from '@mui/material';
import { Search, UserCheck, User, Phone, Mail, MapPin, Calendar, Heart, ShieldCheck } from 'lucide-react';
import api from '../../api';
import PhilippineAddressSelector from './PhilippineAddressSelector';

interface Patient {
  id: string;
  firstName?: string;
  lastName?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  patient_email?: string;
  patient_email_direct?: string;
  patient_email_raw?: string;
  primary_email?: string;
  phoneNumber?: string;
  phone_number?: string;
  phone?: string;
  patient_phone?: string;
  primary_phone?: string;
  dateOfBirth?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  primaryPatient?: {
    phoneNumber?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  };
}

interface Doctor {
  id: string;
  name: string;
}

interface PatientInfoStepperProps {
  mode: 'queue' | 'appointment';
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PatientInfoStepper: React.FC<PatientInfoStepperProps> = ({ mode, open, onClose, onSuccess }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subtle = (opacity: number) => isDark ? `rgba(255,255,255,${opacity})` : `rgba(0,0,0,${opacity})`;

  const [step, setStep] = useState<'search' | 'confirm' | 'form' | 'final'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    gender: 'MALE',
    dateOfBirth: '', // Keeps the YYYY-MM-DD for backend
    doctorId: '',
    reason: '',
    address: '',
    appointmentDate: new Date().toISOString().split('T')[0]
  });

  const [dobParts, setDobParts] = useState({ day: '', month: '', year: '' });
  const [apptParts, setApptParts] = useState({ 
    day: new Date().getDate().toString().padStart(2, '0'), 
    month: (new Date().getMonth() + 1).toString().padStart(2, '0'), 
    year: new Date().getFullYear().toString() 
  });
  
  const [toast, setToast] = useState({
    open: false,
    message: '',
    severity: 'info' as 'info' | 'warning' | 'error' | 'success'
  });

  const showToast = (message: string, severity: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setToast({ open: true, message, severity });
  };

  useEffect(() => {
    if (open) {
      reset();
      fetchDoctors();
    }
  }, [open]);

  const reset = () => {
    setStep('search');
    setSearchQuery('');
    setSearchResults([]);
    setSelectedPatient(null);
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      gender: 'MALE',
      dateOfBirth: '',
      doctorId: '',
      reason: '',
      address: '',
      appointmentDate: new Date().toISOString().split('T')[0]
    });
    setDobParts({ day: '', month: '', year: '' });
    setApptParts({ 
      day: new Date().getDate().toString().padStart(2, '0'), 
      month: (new Date().getMonth() + 1).toString().padStart(2, '0'), 
      year: new Date().getFullYear().toString() 
    });
  };

  const fetchDoctors = async () => {
    try {
      const response = await api.get('/users/doctors');
      const docList = response.data.doctors || (Array.isArray(response.data) ? response.data : []);
      const mappedDoctors = docList.map((d: any) => ({
        id: d.user_id || d.id, // Backend createStaffQueue expects doctor's USER ID
        name: `Dr. ${d.first_name || ''} ${d.last_name || ''}`
      }));
      setDoctors(mappedDoctors);

      // AUTO-SELECT for dedicated staff: Use the ONLY doctor if exactly 1 exists
      if (mappedDoctors.length === 1) {
        setForm(prev => ({ ...prev, doctorId: mappedDoctors[0].id }));
      }
    } catch (err) {
      console.error('Failed to fetch doctors', err);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await api.get(`/staff/patients?search=${encodeURIComponent(searchQuery.trim())}&limit=8`);
      const results = res.data?.patients || (Array.isArray(res.data) ? res.data : []);
      if (results.length > 0) {
        setSearchResults(results);
      } else {
        const parts = searchQuery.trim().split(/\s+/);
        setForm(prev => ({
          ...prev,
          firstName: (parts?.[0] || ''),
          lastName: (parts && parts.length > 1) ? (parts?.[parts.length - 1] || '') : '',
        }));
        setStep('form');
      }
    } catch (err) {
      console.error('Patient search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient);
    const dob = (patient.dateOfBirth || patient.date_of_birth || '').split('T')[0];
    let d = '', m = '', y = '';
    if (dob && dob.includes('-')) {
      const parts = dob.split('-');
      y = parts[0];
      m = parts[1];
      d = parts[2];
    }

    setForm(prev => ({
      ...prev,
      firstName: patient.firstName || patient.first_name || '',
      lastName: patient.lastName || patient.last_name || '',
      email: patient.email || patient.patient_email || patient.patient_email_direct || patient.primary_email || '',
      phone: (patient.phoneNumber || patient.phone_number || '').replace(/\D/g, '').slice(0, 11),
      gender: (patient.gender?.toUpperCase() as any) || 'MALE',
      dateOfBirth: dob,
      address: patient.address || '',
    }));
    setDobParts({ day: d, month: m, year: y });
    setStep('confirm');
  };

  const handleSubmit = async () => {
    const finalDob = (dobParts.year && dobParts.month && dobParts.day) 
      ? `${dobParts.year}-${dobParts.month.padStart(2, '0')}-${dobParts.day.padStart(2, '0')}`
      : form.dateOfBirth || '1900-01-01';

    const finalApptDate = (apptParts.year && apptParts.month && apptParts.day)
      ? `${apptParts.year}-${apptParts.month.padStart(2, '0')}-${apptParts.day.padStart(2, '0')}`
      : form.appointmentDate;

    if (!form.firstName || !form.lastName || !form.doctorId) {
      showToast('First name, last name, and doctor are required.', 'warning');
      return;
    }
    if (mode === 'appointment' && !form.appointmentDate) {
      showToast('Appointment date is required.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'queue') {
        await api.post('/queue/staff', {
          primary_first_name: form.firstName,
          primary_last_name: form.lastName,
          patientEmail: form.email || undefined,
          primary_phone: form.phone || undefined,
          primary_gender: form.gender || 'MALE',
          primary_dob: finalDob,
          primary_address: form.address || undefined,
          doctorUserId: form.doctorId,
          doctorId: form.doctorId,
          target: 'SELF',
          reasonForVisit: form.reason || 'General Consultation',
          existing_patient_id: selectedPatient?.id || undefined
        });
      } else {
        await api.post('/staff/appointments', {
          primary_first_name: form.firstName,
          primary_last_name: form.lastName,
          patientEmail: form.email || undefined,
          primary_phone: form.phone || undefined,
          primary_gender: form.gender || 'MALE',
          primary_dob: finalDob,
          primary_address: form.address || undefined,
          doctorUserId: form.doctorId,
          appointmentDate: finalApptDate,
          target: 'SELF',
          reasonForVisit: form.reason || 'General Consultation',
          existingPatientId: selectedPatient?.id || undefined
        });
      }
      onSuccess();
      showToast(mode === 'queue' ? 'Successfully added to queue!' : 'Appointment successfully created!', 'success');
      setTimeout(() => {
        onClose();
        setIsSubmitting(false);
      }, 1500);
      return; // Skip the finally block to keep button disabled while toasting
    } catch (err: any) {
      console.error(`${mode} creation failed (Full Info):`, err.response?.data || err);
      if (err.response?.data?.code === 'ALREADY_IN_QUEUE') {
        showToast('This patient is already joined in today\'s queue.', 'warning');
      } else {
        showToast(`Error: ${err.response?.data?.message || err.response?.data?.error || `Failed to create ${mode}.`}`, 'error');
      }
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      sx={{
        '& .MuiDialog-paper': {
          bgcolor: isDark ? '#1e293b' : '#ffffff',
          borderRadius: '6px',
          backgroundImage: 'none',
          minHeight: 320,
          overflow: 'hidden',
        }
      }}>
      {/* Step indicator — plain text, same 4 steps in the same order */}
      <Box sx={{ px: 3, pt: 3, pb: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.5 }}>
          Step {['search', 'confirm', 'form', 'final'].indexOf(step) + 1} of 4 — {step === 'search' ? 'Find patient' : step === 'confirm' ? 'Confirm' : step === 'form' ? 'Patient details' : mode === 'queue' ? 'Queue details' : 'Appointment details'}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          {['search', 'confirm', 'form', 'final'].map((s, i) => (
            <Box key={s} sx={{
              flex: 1, height: 3, borderRadius: '6px',
              bgcolor: (['search', 'confirm', 'form', 'final'].indexOf(step) >= i)
                ? 'primary.main' : subtle(0.08),
            }} />
          ))}
        </Stack>
      </Box>

      {/* ─── STEP 1: SEARCH ─── */}
      {step === 'search' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            <Typography component="span" variant="h6" sx={{ fontWeight: 800 }}>Find Patient</Typography>
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
              Search for an existing patient to {mode === 'queue' ? 'queue' : 'schedule'}.
            </Typography>
            <TextField
              autoFocus
              fullWidth
              placeholder="Name or email..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setSearchResults([]); }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px', bgcolor: subtle(0.02) } }}
            />

            {searchResults.length > 0 && (
              <Box sx={{ 
                maxHeight: 300, overflow: 'auto', mt: 1, pr: 1,
                display: 'flex', flexDirection: 'column', gap: 1.5,
                '&::-webkit-scrollbar': { width: 4 },
                '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.1), borderRadius: '6px' }
              }}>
                {searchResults.map((p) => {
                  if (!p) return null;
                  const fName = p.firstName || p.first_name || '';
                  const lName = p.lastName || p.last_name || '';
                  const initials = `${(p.firstName?.[0] || p.first_name?.[0] || '').toUpperCase()}${(p.lastName?.[0] || p.last_name?.[0] || '').toUpperCase()}`;
                  
                  return (
                    <Box
                      key={p.id}
                      onClick={() => handleSelectPatient(p)}
                      sx={{
                        p: 2, display: 'flex', alignItems: 'center', gap: 2,
                        cursor: 'pointer',
                        borderRadius: '6px',
                        border: `1px solid ${subtle(0.06)}`,
                        bgcolor: '#ffffff',
                        '&:hover': {
                          bgcolor: '#f8fafc',
                          borderColor: 'primary.main',
                        },
                      }}>
                      <Avatar sx={{ 
                        width: 44, height: 44, 
                        bgcolor: 'rgba(59,130,246,0.1)', 
                        color: 'primary.main', 
                        fontWeight: 800,
                        fontSize: initials ? '1rem' : '1.2rem',
                        border: '2px solid white'
                      }}>
                        {initials || <User size={20} />}
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: 'text.primary', fontSize: '0.9rem' }}>
                          {fName} {lName}
                        </Typography>
                      <Stack direction="row" spacing={1.5} sx={{ mt: 0.5 }}>
                         <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                           <Mail size={12} /> {p.patient_email || p.email || p.patient_email_direct || p.primary_email || p.patient_email_raw || 'No email'}
                         </Typography>
                         {(p.phone_number || p.phone || p.primary_phone || p.patient_phone || p.primary_contact) && (
                           <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                             <Phone size={12} /> {p.phone_number || p.phone || p.primary_phone || p.patient_phone || p.primary_contact}
                           </Typography>
                         )}
                      </Stack>
                    </Box>
                    <Button 
                      size="small" 
                      variant="text" 
                      sx={{ 
                        fontWeight: 700, 
                        minWidth: 0,
                        px: 1,
                        fontSize: '0.7rem',
                        textTransform: 'none' 
                      }}
                    >
                      Select
                    </Button>
                    </Box>
                  );
                })}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1, justifyContent: 'space-between' }}>
            <Button onClick={() => setStep('form')} sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Skip — New Patient
            </Button>
            <Stack direction="row" spacing={1}>
              <Button onClick={onClose} sx={{ color: 'text.secondary', fontWeight: 600 }}>Cancel</Button>
              <Button onClick={handleSearch} variant="contained" disabled={!searchQuery.trim() || isSearching} sx={{ borderRadius: '6px', fontWeight: 700 }}>
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </Stack>
          </DialogActions>
        </>
      )}

      {/* ─── STEP 1.5: CONFIRM ─── */}
      {step === 'confirm' && selectedPatient && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography component="span" variant="h6" sx={{ fontWeight: 800 }}>Confirm Patient</Typography>
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: '16px !important' }}>
            <Box sx={{ 
              p: 3, bgcolor: 'rgba(59,130,246,0.04)', 
              borderRadius: '6px', border: '1px solid rgba(59,130,246,0.1)',
              display: 'flex', flexWrap: 'wrap', gap: 3
            }}>
               <Avatar sx={{
                 width: 80, height: 80,
                 bgcolor: 'primary.main', fontSize: '1.8rem', fontWeight: 900,
               }}>
                 {(selectedPatient.first_name?.[0] || '').toUpperCase()}{(selectedPatient.last_name?.[0] || '').toUpperCase()}
               </Avatar>
               <Box sx={{ flex: 1, minWidth: 200 }}>
                 <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary' }}>
                   {selectedPatient.firstName || selectedPatient.first_name} {selectedPatient.lastName || selectedPatient.last_name}
                 </Typography>
                 <Chip 
                   label="Existing Patient" 
                   size="small" 
                   color="primary" 
                   sx={{ mt: 0.5, fontWeight: 700, fontSize: '0.65rem' }} 
                 />
                 
                 <Stack direction="row" spacing={3} sx={{ mt: 1.5 }}>
                     <Box sx={{ flex: 1 }}>
                       <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                         <Calendar size={12} /> Birth Date
                       </Typography>
                       <Typography variant="body2" sx={{ fontWeight: 600 }}>
                         {(selectedPatient.dateOfBirth || selectedPatient.date_of_birth) ? new Date(selectedPatient.dateOfBirth || selectedPatient.date_of_birth || '').toLocaleDateString() : 'Not set'}
                       </Typography>
                     </Box>
                     <Box sx={{ flex: 1 }}>
                       <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                         <Heart size={12} /> Gender
                       </Typography>
                       <Typography variant="body2" sx={{ fontWeight: 600 }}>
                         {selectedPatient.gender && selectedPatient.gender !== '' ? selectedPatient.gender : 'Not set'}
                       </Typography>
                     </Box>
                 </Stack>
               </Box>
            </Box>

            <Stack spacing={2}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: '6px', bgcolor: subtle(0.02) }}>
                <Box sx={{ color: 'primary.main', bgcolor: 'rgba(59,130,246,0.1)', p: 1, borderRadius: 1.5 }}>
                  <Mail size={18} />
                </Box>
                <Box>
                   <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>Email Address</Typography>
                   <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedPatient.email || selectedPatient.patient_email || selectedPatient.patient_email_direct || selectedPatient.primary_email || selectedPatient.patient_email_raw || selectedPatient.primaryPatient?.email || 'None provided'}</Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: '6px', bgcolor: subtle(0.02) }}>
                <Box sx={{ color: 'primary.main', bgcolor: 'rgba(59,130,246,0.1)', p: 1, borderRadius: 1.5 }}>
                  <Phone size={18} />
                </Box>
                <Box>
                   <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>Phone Number</Typography>
                   <Typography variant="body2" sx={{ fontWeight: 600 }}>
                     {selectedPatient.phoneNumber || selectedPatient.phone_number || selectedPatient.phone || selectedPatient.primary_phone || selectedPatient.patient_phone || selectedPatient.primaryPatient?.phoneNumber || 'None provided'}
                   </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: '6px', bgcolor: subtle(0.02) }}>
                <Box sx={{ color: 'primary.main', bgcolor: 'rgba(59,130,246,0.1)', p: 1, borderRadius: 1.5 }}>
                  <MapPin size={18} />
                </Box>
                <Box>
                   <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>Home Address</Typography>
                   <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedPatient.address && selectedPatient.address !== '' ? selectedPatient.address : 'No address on file'}</Typography>
                </Box>
              </Box>
            </Stack>

            <Typography variant="caption" sx={{ color: 'primary.main', textAlign: 'center', fontWeight: 600, bgcolor: 'rgba(59,130,246,0.05)', py: 1, borderRadius: '6px' }}>
              Please confirm if this is the correct patient before proceeding.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1, gap: 1.5 }}>
            <Button 
               fullWidth 
               variant="outlined" 
               onClick={() => { setSelectedPatient(null); setStep('search'); }}
               sx={{ borderRadius: '6px', py: 1.5, fontWeight: 700, textTransform: 'none' }}
            >
              Wrong Patient
            </Button>
            <Button 
               fullWidth 
               variant="contained" 
               onClick={() => setStep('final')}
               sx={{ borderRadius: '6px', py: 1.5, fontWeight: 800, textTransform: 'none', boxShadow: 'none' }}
            >
              Yes, Correct Patient
            </Button>
          </DialogActions>
        </>
      )}

      {/* ─── STEP 2: FORM ─── */}
      {step === 'form' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            <Typography component="span" variant="h6" sx={{ fontWeight: 800 }}>Patient Information</Typography>
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
            <Stack direction="row" spacing={2}>
              <TextField autoFocus label="First Name" fullWidth value={form.firstName} onChange={e => setForm(f => ({...f, firstName: e.target.value}))} />
              <TextField label="Last Name" fullWidth value={form.lastName} onChange={e => setForm(f => ({...f, lastName: e.target.value}))} />
            </Stack>
            
            <TextField label="Email Address (Optional)" fullWidth value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
            
            <Stack direction="row" spacing={2}>
              <TextField 
                label="Phone Number" 
                fullWidth 
                placeholder="09XXXXXXXXX"
                value={form.phone} 
                onChange={e => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 11);
                  setForm(f => ({...f, phone: val}));
                }} 
              />
              <TextField select label="Gender" fullWidth value={form.gender} onChange={e => setForm(f => ({...f, gender: e.target.value}))}>
                <MenuItem value="MALE">Male</MenuItem>
                <MenuItem value="FEMALE">Female</MenuItem>
              </TextField>
            </Stack>

            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>
                Date of Birth *
              </Typography>
              <Stack direction="row" spacing={1}>
                <FormControl fullWidth size="small">
                  <Select
                    value={dobParts.month}
                    displayEmpty
                    onChange={e => setDobParts(d => ({ ...d, month: e.target.value }))}
                  >
                    <MenuItem value="" disabled>Month</MenuItem>
                    {Array.from({ length: 12 }, (_, i) => (
                      <MenuItem key={i + 1} value={(i + 1).toString().padStart(2, '0')}>
                        {new Date(0, i).toLocaleString('en-US', { month: 'long' })}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <FormControl sx={{ width: 100 }} size="small">
                  <Select
                    value={dobParts.day}
                    displayEmpty
                    onChange={e => setDobParts(d => ({ ...d, day: e.target.value }))}
                  >
                    <MenuItem value="" disabled>Day</MenuItem>
                    {Array.from({ length: 31 }, (_, i) => (
                      <MenuItem key={i + 1} value={(i + 1).toString().padStart(2, '0')}>
                        {i + 1}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl sx={{ width: 120 }} size="small">
                  <Select
                    value={dobParts.year}
                    displayEmpty
                    onChange={e => setDobParts(d => ({ ...d, year: e.target.value }))}
                  >
                    <MenuItem value="" disabled>Year</MenuItem>
                    {Array.from({ length: 100 }, (_, i) => {
                      const y = new Date().getFullYear() - i;
                      return <MenuItem key={y} value={y.toString()}>{y}</MenuItem>;
                    })}
                  </Select>
                </FormControl>
              </Stack>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1.5, display: 'block' }}>
                Home Address Selection *
              </Typography>
              <PhilippineAddressSelector 
                onAddressChange={(addr) => {
                  setForm(f => ({
                    ...f,
                    address: `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`
                  }));
                }}
                initialAddressNames={{
                  provinceName: form.address.split(', ')?.[2],
                  cityName: form.address.split(', ')?.[1],
                  barangayName: form.address.split(', ')?.[0]
                }}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1 }}>
            <Button onClick={() => setStep('search')} sx={{ color: 'text.secondary', fontWeight: 600 }}>Back</Button>
            <Button 
              onClick={() => setStep('final')} 
              variant="contained" 
              disabled={
                !form.firstName || 
                !form.lastName || 
                form.phone.length !== 11 || 
                !form.address || 
                !dobParts.day || 
                !dobParts.month || 
                dobParts.year.length !== 4
              } 
              sx={{ borderRadius: '6px', fontWeight: 700 }}
            >
              Next
            </Button>
          </DialogActions>
        </>
      )}

      {/* ─── STEP 3: FINAL ─── */}
      {step === 'final' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            <Typography component="span" variant="h6" sx={{ fontWeight: 800 }}>{mode === 'queue' ? 'Queue Details' : 'Appointment Details'}</Typography>
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
             <Box sx={{ p: 2, bgcolor: subtle(0.04), borderRadius: '6px', display: 'flex', alignItems: 'center', gap: 2 }}>
               <Avatar sx={{ bgcolor: 'primary.main' }}>{(form.firstName?.[0] || '').toUpperCase()}{(form.lastName?.[0] || '').toUpperCase()}</Avatar>
               <Box>
                 <Typography variant="body2" sx={{ fontWeight: 700 }}>{form.firstName} {form.lastName}</Typography>
                 <Typography variant="caption" sx={{ color: 'text.secondary' }}>{selectedPatient ? 'Existing Patient' : 'New Patient'}</Typography>
               </Box>
             </Box>

            <TextField select label="Assign Doctor" fullWidth value={form.doctorId} onChange={e => setForm(f => ({...f, doctorId: e.target.value}))}>
              {doctors.map(doc => <MenuItem key={doc.id} value={doc.id}>{doc.name}</MenuItem>)}
            </TextField>

            {mode === 'appointment' && (
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1, display: 'block' }}>
                  Appointment Date *
                </Typography>
                <Stack direction="row" spacing={1}>
                  <FormControl fullWidth size="small">
                    <Select
                      value={apptParts.month}
                      displayEmpty
                      onChange={e => setApptParts(prev => ({ ...prev, month: e.target.value }))}
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <MenuItem key={i + 1} value={(i + 1).toString().padStart(2, '0')}>
                          {new Date(0, i).toLocaleString('en-US', { month: 'long' })}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  
                  <FormControl sx={{ width: 100 }} size="small">
                    <Select
                      value={apptParts.day}
                      displayEmpty
                      onChange={e => setApptParts(prev => ({ ...prev, day: e.target.value }))}
                    >
                      {Array.from({ length: 31 }, (_, i) => (
                        <MenuItem key={i + 1} value={(i + 1).toString().padStart(2, '0')}>
                          {i + 1}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl sx={{ width: 120 }} size="small">
                    <Select
                      value={apptParts.year}
                      displayEmpty
                      onChange={e => setApptParts(prev => ({ ...prev, year: e.target.value }))}
                    >
                      {Array.from({ length: 3 }, (_, i) => {
                        const y = new Date().getFullYear() + i;
                        return <MenuItem key={y} value={y.toString()}>{y}</MenuItem>;
                      })}
                    </Select>
                  </FormControl>
                </Stack>
              </Box>
            )}

            <TextField label="Reason for Visit" multiline rows={3} fullWidth value={form.reason} onChange={e => setForm(f => ({...f, reason: e.target.value}))} />
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1 }}>
            <Button onClick={() => setStep(selectedPatient ? 'search' : 'form')} sx={{ color: 'text.secondary', fontWeight: 600 }}>Back</Button>
            <Button onClick={handleSubmit} variant="contained" disabled={isSubmitting || !form.doctorId} sx={{ borderRadius: '6px', fontWeight: 700 }}>
              {isSubmitting ? 'Creating...' : mode === 'queue' ? 'Add to Queue' : 'Create Appointment'}
            </Button>
          </DialogActions>
        </>
      )}

      {/* Modern Toast Notification */}
      <Dialog
        open={toast.open}
        onClose={() => setToast(t => ({ ...t, open: false }))}
        hideBackdrop
        slotProps={{
          paper: {
            sx: {
              position: 'absolute',
              top: 20,
              m: 0,
              bgcolor: toast.severity === 'success' ? '#15803d' : toast.severity === 'warning' ? '#b45309' : '#b91c1c',
              color: 'white',
              borderRadius: '6px',
              boxShadow: 'none',
              minWidth: 300,
              pointerEvents: 'auto'
            }
          }
        }}
      >
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography sx={{ fontWeight: 700, flex: 1 }}>{toast.message}</Typography>
          <Button size="small" sx={{ color: 'white', fontWeight: 800 }} onClick={() => setToast(t => ({ ...t, open: false }))}>OK</Button>
        </Box>
      </Dialog>
    </Dialog>
  );
};
