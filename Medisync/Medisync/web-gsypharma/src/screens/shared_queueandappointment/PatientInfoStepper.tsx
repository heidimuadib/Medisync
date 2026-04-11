import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Stack, CircularProgress,
  Button, TextField, InputAdornment, Avatar, Chip,
  MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
  useTheme, Divider
} from '@mui/material';
import { Search, UserCheck } from 'lucide-react';
import api from '../../api';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  patient_email?: string;
  patient_email_direct?: string;
  phone_number?: string;
  gender?: string;
  date_of_birth?: string;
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

  const [step, setStep] = useState<'search' | 'form' | 'final'>('search');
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
    dateOfBirth: '',
    doctorId: '',
    reason: '',
    appointmentDate: new Date().toISOString().split('T')[0]
  });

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
      appointmentDate: new Date().toISOString().split('T')[0]
    });
  };

  const fetchDoctors = async () => {
    try {
      const response = await api.get('/doctors');
      setDoctors(response.data.map((d: any) => ({
        id: d.id,
        name: `Dr. ${d.first_name} ${d.last_name}`
      })));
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
          firstName: parts[0] || '',
          lastName: parts.length > 1 ? parts[parts.length - 1] : '',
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
    setForm(prev => ({
      ...prev,
      firstName: patient.first_name || '',
      lastName: patient.last_name || '',
      email: patient.patient_email || patient.patient_email_direct || patient.email || '',
      phone: patient.phone_number || '',
      gender: (patient.gender?.toUpperCase() as any) || 'MALE',
      dateOfBirth: patient.date_of_birth ? new Date(patient.date_of_birth).toISOString().split('T')[0] : '',
    }));
    setStep('final');
  };

  const handleSubmit = async () => {
    if (!form.firstName || !form.lastName || !form.doctorId) {
      alert('First name, last name, and doctor are required.');
      return;
    }
    if (mode === 'appointment' && !form.appointmentDate) {
      alert('Appointment date is required.');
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
          primary_dob: form.dateOfBirth || '1900-01-01',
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
          primary_dob: form.dateOfBirth || '1900-01-01',
          doctorId: form.doctorId,
          appointmentDate: form.appointmentDate,
          target: 'SELF',
          reasonForVisit: form.reason || 'General Consultation',
          existingPatientId: selectedPatient?.id || undefined
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(`${mode} creation failed:`, err);
      alert(err.response?.data?.message || `Failed to create ${mode}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: isDark ? '#1e293b' : '#ffffff',
          borderRadius: 4,
          backgroundImage: 'none',
          minHeight: 320,
          overflow: 'hidden',
        }
      }}>
      {/* Step indicator */}
      <Box sx={{ px: 3, pt: 3, pb: 0 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          {['search', 'form', 'final'].map((s, i) => (
            <Box key={s} sx={{
              flex: 1, height: 3, borderRadius: 2,
              bgcolor: (['search', 'form', 'final'].indexOf(step) >= i)
                ? 'primary.main' : subtle(0.08),
              transition: 'all 0.3s',
            }} />
          ))}
        </Stack>
      </Box>

      {/* ─── STEP 1: SEARCH ─── */}
      {step === 'search' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            Find Patient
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
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    {isSearching ? <CircularProgress size={16} /> : <Search size={16} color="#64748b" />}
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5, bgcolor: subtle(0.02) } }}
            />

            {searchResults.length > 0 && (
              <Box sx={{ maxHeight: 260, overflow: 'auto', borderRadius: 2, border: `1px solid ${subtle(0.08)}` }}>
                {searchResults.map((p, idx) => (
                  <Box
                    key={p.id}
                    onClick={() => handleSelectPatient(p)}
                    sx={{
                      p: 2, display: 'flex', alignItems: 'center', gap: 2,
                      cursor: 'pointer', transition: 'all 0.2s',
                      borderBottom: idx < searchResults.length - 1 ? `1px solid ${subtle(0.05)}` : 'none',
                      '&:hover': { bgcolor: 'rgba(59,130,246,0.06)' },
                    }}>
                    <Avatar sx={{ width: 38, height: 38, bgcolor: 'rgba(59,130,246,0.1)', color: 'primary.main', fontWeight: 800 }}>
                      {p.first_name[0]}{p.last_name[0]}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.first_name} {p.last_name}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {p.patient_email || p.email || 'No email'}{p.phone_number ? ` • ${p.phone_number}` : ''}
                      </Typography>
                    </Box>
                    <Chip label="Select" size="small" sx={{ fontWeight: 600, color: 'primary.main', bgcolor: 'rgba(59,130,246,0.08)' }} />
                  </Box>
                ))}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1, justifyContent: 'space-between' }}>
            <Button onClick={() => setStep('form')} sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Skip — New Patient
            </Button>
            <Stack direction="row" spacing={1}>
              <Button onClick={onClose} sx={{ color: 'text.secondary', fontWeight: 600 }}>Cancel</Button>
              <Button onClick={handleSearch} variant="contained" disabled={!searchQuery.trim() || isSearching} sx={{ borderRadius: 2, fontWeight: 700 }}>
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </Stack>
          </DialogActions>
        </>
      )}

      {/* ─── STEP 2: FORM ─── */}
      {step === 'form' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            Patient Information
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
            <Stack direction="row" spacing={2}>
              <TextField autoFocus label="First Name" fullWidth value={form.firstName} onChange={e => setForm(f => ({...f, firstName: e.target.value}))} />
              <TextField label="Last Name" fullWidth value={form.lastName} onChange={e => setForm(f => ({...f, lastName: e.target.value}))} />
            </Stack>
            <TextField label="Email Address (Optional)" fullWidth value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
            <Stack direction="row" spacing={2}>
              <TextField label="Phone Number" fullWidth value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} />
              <TextField select label="Gender" fullWidth value={form.gender} onChange={e => setForm(f => ({...f, gender: e.target.value}))}>
                <MenuItem value="MALE">Male</MenuItem>
                <MenuItem value="FEMALE">Female</MenuItem>
              </TextField>
            </Stack>
            <TextField label="Date of Birth" type="date" fullWidth value={form.dateOfBirth} onChange={e => setForm(f => ({...f, dateOfBirth: e.target.value}))} InputLabelProps={{ shrink: true }} />
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1 }}>
            <Button onClick={() => setStep('search')} sx={{ color: 'text.secondary', fontWeight: 600 }}>Back</Button>
            <Button onClick={() => setStep('final')} variant="contained" disabled={!form.firstName || !form.lastName} sx={{ borderRadius: 2, fontWeight: 700 }}>
              Next
            </Button>
          </DialogActions>
        </>
      )}

      {/* ─── STEP 3: FINAL ─── */}
      {step === 'final' && (
        <>
          <DialogTitle sx={{ fontWeight: 800, color: 'text.primary', pb: 0.5, pt: 1 }}>
            {mode === 'queue' ? 'Queue Details' : 'Appointment Details'}
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
             <Box sx={{ p: 2, bgcolor: subtle(0.04), borderRadius: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
               <Avatar sx={{ bgcolor: 'primary.main' }}>{form.firstName[0]}{form.lastName[0]}</Avatar>
               <Box>
                 <Typography variant="body2" sx={{ fontWeight: 700 }}>{form.firstName} {form.lastName}</Typography>
                 <Typography variant="caption" sx={{ color: 'text.secondary' }}>{selectedPatient ? 'Existing Patient' : 'New Patient'}</Typography>
               </Box>
             </Box>

            <TextField select label="Assign Doctor" fullWidth value={form.doctorId} onChange={e => setForm(f => ({...f, doctorId: e.target.value}))}>
              {doctors.map(doc => <MenuItem key={doc.id} value={doc.id}>{doc.name}</MenuItem>)}
            </TextField>

            {mode === 'appointment' && (
              <TextField label="Appointment Date" type="date" fullWidth value={form.appointmentDate} onChange={e => setForm(f => ({...f, appointmentDate: e.target.value}))} InputLabelProps={{ shrink: true }} />
            )}

            <TextField label="Reason for Visit" multiline rows={3} fullWidth value={form.reason} onChange={e => setForm(f => ({...f, reason: e.target.value}))} />
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1 }}>
            <Button onClick={() => setStep(selectedPatient ? 'search' : 'form')} sx={{ color: 'text.secondary', fontWeight: 600 }}>Back</Button>
            <Button onClick={handleSubmit} variant="contained" disabled={isSubmitting || !form.doctorId} sx={{ borderRadius: 2, fontWeight: 700 }}>
              {isSubmitting ? 'Creating...' : mode === 'queue' ? 'Add to Queue' : 'Create Appointment'}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
};
