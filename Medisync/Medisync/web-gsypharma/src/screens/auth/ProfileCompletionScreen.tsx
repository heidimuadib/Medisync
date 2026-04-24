import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Paper,
  CircularProgress,
  Alert,
  Fade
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

export default function ProfileCompletionScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
        // Pre-fill if we have basic info from Google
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };



  const handleSubmit = async () => {
    if (!formData.first_name || !formData.last_name || !formData.date_of_birth || !formData.gender || !formData.phone_number || !formData.address) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.phone_number.length !== 11) {
      setError('Phone number must be exactly 11 digits');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/complete-profile', formData);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/patient/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to complete profile');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    '& .MuiOutlinedInput-root': {
      color: 'white',
      bgcolor: 'rgba(255, 255, 255, 0.05)',
      borderRadius: 3,
      transition: 'all 0.2s ease-in-out',
      '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.1)' },
      '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.3)' },
      '&.Mui-focused fieldset': { borderColor: 'primary.main', borderWidth: '2px' },
    },
    '& .MuiInputLabel-root': { color: 'rgba(255, 255, 255, 0.5)' },
    '& .MuiInputLabel-root.Mui-focused': { color: 'primary.main' },
    '& .MuiInputLabel-root.Mui-error': { color: '#fca5a5' },
    '& .MuiOutlinedInput-input': { '&::placeholder': { color: 'rgba(255, 255, 255, 0.3)', opacity: 1 } },
    mb: 2.5
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      background: 'radial-gradient(circle at top right, #1e293b 0%, #0f172a 100%)',
      py: 6
    }}>
      <Container maxWidth="sm">
        <Fade in={true} timeout={800}>
          <Paper elevation={0} sx={{
            p: { xs: 4, md: 6 },
            borderRadius: 6,
            bgcolor: 'rgba(15, 23, 42, 0.8)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}>
            <Box sx={{ textAlign: 'center', mb: 5 }}>
              <Box sx={{
                width: 72,
                height: 72,
                bgcolor: 'primary.main',
                borderRadius: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                color: 'white',
                fontSize: 36,
                boxShadow: '0 10px 20px rgba(37, 99, 235, 0.3)',
                transform: 'rotate(-5deg)'
              }}>
                ✨
              </Box>
              <Typography variant="h3" sx={{ fontWeight: "900", color: 'white', letterSpacing: '-0.02em', mb: 1 }}>
                Complete Your Profile
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 500 }}>
                Just a few more details to get you started with GSY Pharma.
              </Typography>
            </Box>



            {error && <Alert severity="error" sx={{ mb: 4, borderRadius: 3, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</Alert>}

            <Box component="form" noValidate>
              <Grid container spacing={2}>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    label="First Name"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                    sx={inputStyle}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    label="Middle Name (Optional)"
                    name="middle_name"
                    value={formData.middle_name}
                    onChange={handleChange}
                    sx={inputStyle}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    label="Last Name"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    required
                    sx={inputStyle}
                  />
                </Grid>
                <Grid size={12}>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', mb: 1.5, ml: 1 }}>Birthdate</Typography>
                  <Grid container spacing={1.5}>
                    <Grid size={5}>
                      <TextField
                        fullWidth
                        select
                        label="Month"
                        value={formData.date_of_birth.split('-')[1] || ''}
                        onChange={(e) => {
                          const parts = formData.date_of_birth.split('-');
                          const year = parts[0] || '1990';
                          const day = parts[2] || '01';
                          setFormData(prev => ({ ...prev, date_of_birth: `${year}-${e.target.value}-${day}` }));
                        }}
                        sx={inputStyle}
                      >
                        {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                          <MenuItem key={m} value={(i + 1).toString().padStart(2, '0')}>{m}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={3}>
                      <TextField
                        fullWidth
                        select
                        label="Day"
                        value={formData.date_of_birth.split('-')[2] || ''}
                        onChange={(e) => {
                          const parts = formData.date_of_birth.split('-');
                          const year = parts[0] || '1990';
                          const month = parts[1] || '01';
                          setFormData(prev => ({ ...prev, date_of_birth: `${year}-${month}-${e.target.value}` }));
                        }}
                        sx={inputStyle}
                      >
                        {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(d => (
                          <MenuItem key={d} value={d}>{d}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={4}>
                      <TextField
                        fullWidth
                        select
                        label="Year"
                        value={formData.date_of_birth.split('-')[0] || ''}
                        onChange={(e) => {
                          const parts = formData.date_of_birth.split('-');
                          const month = parts[1] || '01';
                          const day = parts[2] || '01';
                          setFormData(prev => ({ ...prev, date_of_birth: `${e.target.value}-${month}-${day}` }));
                        }}
                        sx={inputStyle}
                      >
                        {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                          <MenuItem key={y} value={y}>{y}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    select
                    label="Gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    required
                    sx={inputStyle}
                  >
                    {GENDER_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField
                    fullWidth
                    label="Contact Number"
                    name="phone_number"
                    placeholder="09123456789"
                    value={formData.phone_number}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 11);
                      setFormData({ ...formData, phone_number: val });
                    }}
                    slotProps={{ htmlInput: { maxLength: 11, inputMode: 'numeric' } }}
                    required
                    sx={inputStyle}
                  />
                </Grid>

                <Grid size={12} sx={{
                  mt: 1, mb: 3,
                  '& .MuiOutlinedInput-root': {
                    color: 'white',
                    bgcolor: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: 3,
                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.1)' },
                    '&:hover fieldset': { borderColor: 'rgba(255, 255, 255, 0.3)' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255, 255, 255, 0.5)' },
                  '& .MuiSelect-icon': { color: 'rgba(255, 255, 255, 0.5)' }
                }}>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', mb: 2, ml: 1 }}>Home Address</Typography>
                  <PhilippineAddressSelector
                    onAddressChange={(addr) => {
                      const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
                      setFormData({ ...formData, address: formatted });
                    }}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 4 }}>
                <Button
                  onClick={handleSubmit}
                  variant="contained"
                  fullWidth
                  disabled={loading}
                  sx={{
                    borderRadius: 4,
                    py: 2,
                    bgcolor: '#2563EB',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    boxShadow: '0 10px 20px rgba(37, 99, 235, 0.3)',
                    '&:hover': { bgcolor: '#1D4ED8', transform: 'translateY(-2px)' },
                    transition: 'all 0.2s ease-in-out'
                  }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Complete Your Profile'}
                </Button>
              </Box>
            </Box>
          </Paper>
        </Fade>
      </Container>
    </Box>
  );
}
