import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import PhilippineAddressSelector from '../shared_queueandappointment/PhilippineAddressSelector';

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

// Light input style (white surface, navy text, blue focus).
const lightInput = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#ffffff',
    borderRadius: '6px',
    '& fieldset': { borderColor: '#e2e8f0' },
    '&:hover fieldset': { borderColor: '#94a3b8' },
    '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
  },
  '& .MuiInputLabel-root': {
    color: '#475569',
    '&.Mui-focused': { color: '#3b82f6' },
  },
  '& .MuiInputBase-input': {
    color: '#0f172a',
  },
};

// Errors name the cause and the next step.
const serverMessage = (err: unknown): string | undefined => {
  if (typeof err !== 'object' || err === null) return undefined;
  const data = (err as { response?: { data?: { message?: unknown } } }).response?.data;
  return typeof data?.message === 'string' ? data.message : undefined;
};

export default function ProfileCompletionScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    gender: 'MALE',
    date_of_birth: '',
    phone_number: '',
    address: '',
  });

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setFormData(prev => ({
          ...prev,
          first_name: prev.first_name || user.firstName || user.first_name || '',
          last_name: prev.last_name || user.lastName || user.last_name || '',
        }));
      } catch (e) {
        console.error('Failed to parse user from localStorage');
      }
    }
  }, []);

  const clearFieldError = (name: string) => {
    setFieldErrors(prev => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    clearFieldError(name);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.first_name.trim()) errors.first_name = 'Enter your first name.';
    if (!formData.last_name.trim()) errors.last_name = 'Enter your last name.';
    if (!formData.date_of_birth) errors.date_of_birth = 'Select your date of birth.';
    if (!formData.phone_number) errors.phone_number = 'Enter your phone number.';
    else if (formData.phone_number.length !== 11) errors.phone_number = 'Phone number must be exactly 11 digits.';
    if (!formData.address.trim()) errors.address = 'Select your address.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/complete-profile', formData);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/patient/dashboard');
    } catch (err: unknown) {
      setError(serverMessage(err) || 'Failed to complete profile. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: '#ffffff',
      p: { xs: 2, sm: 4 },
    }}>
      <Paper elevation={0} sx={{
        width: '100%',
        maxWidth: '720px',
        p: { xs: 3, md: 6 },
      }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 700, mb: 1, letterSpacing: '-0.02em' }}>
            Complete Profile
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', fontWeight: 400 }}>
            Fill in your personal information to continue.
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 4, borderRadius: 1 }}>{error}</Alert>}

        <Box component="form" noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 700 }}>
            Step 1 of 3 — Legal Name
          </Typography>

          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField fullWidth label="First Name" name="first_name" value={formData.first_name} onChange={handleChange} required sx={lightInput} error={!!fieldErrors.first_name} helperText={fieldErrors.first_name} />
            </Grid>
            <Grid size={6}>
              <TextField fullWidth label="Last Name" name="last_name" value={formData.last_name} onChange={handleChange} required sx={lightInput} error={!!fieldErrors.last_name} helperText={fieldErrors.last_name} />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth label="Middle Name (Optional)" name="middle_name" value={formData.middle_name} onChange={handleChange} sx={lightInput} />
            </Grid>
          </Grid>

          <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 700, mt: 2 }}>
            Step 2 of 3 — Contact &amp; Identity
          </Typography>

          <Box>
            <Typography variant="body2" sx={{ color: '#475569', mb: 1, fontWeight: 600, fontSize: '0.875rem' }}>Date of birth</Typography>
            <Grid container spacing={1.5}>
              <Grid size={5}>
                <TextField fullWidth select label="Month" value={formData.date_of_birth.split('-')[1] || ''} onChange={(e) => {
                  const parts = formData.date_of_birth.split('-');
                  const year = parts[0] || '1990';
                  const day = parts[2] || '01';
                  setFormData(prev => ({ ...prev, date_of_birth: `${year}-${e.target.value}-${day}` }));
                  clearFieldError('date_of_birth');
                }} sx={lightInput}>
                  {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                    <MenuItem key={m} value={(i + 1).toString().padStart(2, '0')}>{m}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={3}>
                <TextField fullWidth select label="Day" value={formData.date_of_birth.split('-')[2] || ''} onChange={(e) => {
                  const parts = formData.date_of_birth.split('-');
                  const year = parts[0] || '1990';
                  const month = parts[1] || '01';
                  setFormData(prev => ({ ...prev, date_of_birth: `${year}-${month}-${e.target.value}` }));
                  clearFieldError('date_of_birth');
                }} sx={lightInput}>
                  {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                    <MenuItem key={d} value={d}>{d}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={4}>
                <TextField fullWidth select label="Year" value={formData.date_of_birth.split('-')[0] || ''} onChange={(e) => {
                  const parts = formData.date_of_birth.split('-');
                  const month = parts[1] || '01';
                  const day = parts[2] || '01';
                  setFormData(prev => ({ ...prev, date_of_birth: `${e.target.value}-${month}-${day}` }));
                  clearFieldError('date_of_birth');
                }} sx={lightInput}>
                  {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
            {fieldErrors.date_of_birth && (
              <Typography variant="body2" sx={{ color: '#d32f2f', mt: 1 }}>{fieldErrors.date_of_birth}</Typography>
            )}
          </Box>

          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField fullWidth select label="Gender" name="gender" value={formData.gender} onChange={handleChange} required sx={lightInput}>
                {GENDER_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={6}>
              <TextField fullWidth label="Phone" name="phone_number" value={formData.phone_number} onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 11);
                setFormData({ ...formData, phone_number: val });
                clearFieldError('phone_number');
              }} slotProps={{ htmlInput: { maxLength: 11, inputMode: 'numeric' } }} required sx={lightInput} error={!!fieldErrors.phone_number} helperText={fieldErrors.phone_number} />
            </Grid>
          </Grid>

          <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 700, mt: 2 }}>
            Step 3 of 3 — Permanent Address
          </Typography>

          <Box>
            <PhilippineAddressSelector onAddressChange={(addr) => {
              const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
              setFormData({ ...formData, address: formatted });
              clearFieldError('address');
            }} />
            {fieldErrors.address && (
              <Typography variant="body2" sx={{ color: '#d32f2f', mt: 1 }}>{fieldErrors.address}</Typography>
            )}
          </Box>

          <Button
            type="submit" variant="contained" fullWidth disabled={loading}
            sx={{
              py: 1.5, mt: 2, borderRadius: 1, bgcolor: '#3b82f6', textTransform: 'none', fontWeight: 700, fontSize: '1rem',
              '&:hover': { bgcolor: '#2563eb' },
            }}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Complete Setup'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
