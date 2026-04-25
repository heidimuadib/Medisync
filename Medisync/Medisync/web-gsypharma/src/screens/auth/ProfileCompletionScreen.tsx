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
  Fade,
  Stack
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

  const modernInput = {
    '& .MuiOutlinedInput-root': {
      bgcolor: 'rgba(255, 255, 255, 0.02)',
      borderRadius: '12px',
      transition: 'all 0.3s ease',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      '&:hover': {
        bgcolor: 'rgba(255, 255, 255, 0.04)',
        borderColor: 'rgba(59, 130, 246, 0.3)',
      },
      '&.Mui-focused': {
        bgcolor: 'rgba(59, 130, 246, 0.04)',
        borderColor: '#3b82f6',
        boxShadow: '0 0 0 4px rgba(59, 130, 246, 0.1)',
      },
      '& fieldset': { border: 'none' },
    },
    '& .MuiInputLabel-root': {
      color: 'rgba(255, 255, 255, 0.5)',
      '&.Mui-focused': { color: '#3b82f6' },
    },
    '& .MuiInputBase-input': {
      color: 'white',
      padding: '16px',
    },
    mb: 2
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#040914',
      p: { xs: 0, sm: 4 },
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Decorative Glows */}
      <Box sx={{ position: 'absolute', top: '-10%', right: '-10%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)', filter: 'blur(80px)' }} />
      <Box sx={{ position: 'absolute', bottom: '-10%', left: '-10%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(139,92,246,0.05) 0%, transparent 70%)', filter: 'blur(80px)' }} />

      <Fade in timeout={800}>
        <Paper elevation={0} sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          width: '100%',
          maxWidth: '1100px',
          height: { xs: 'auto', md: '750px' },
          bgcolor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(20px)',
          borderRadius: { xs: 0, md: '32px' },
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 32px 128px rgba(0,0,0,0.8)',
          overflow: 'hidden',
          position: 'relative',
          zIndex: 1
        }}>
          
          {/* LEFT PANEL: Scrollable Form */}
          <Box sx={{
            flex: 1.2,
            height: '100%',
            overflowY: 'auto',
            p: { xs: 4, md: 8 },
            '&::-webkit-scrollbar': { width: '5px' },
            '&::-webkit-scrollbar-track': { background: 'transparent' },
            '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.05)', borderRadius: '10px' }
          }}>
            <Box sx={{ mb: 5 }}>
              <Typography variant="h4" sx={{ color: 'white', fontWeight: 900, mb: 1, letterSpacing: '-0.02em' }}>
                Complete Profile
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                Fill in your personal information to continue.
              </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 4, borderRadius: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.1)' }}>{error}</Alert>}

            <Box component="form" noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="overline" sx={{ color: '#3b82f6', fontWeight: 800, letterSpacing: 2, mb: 1 }}>
                Legal Name
              </Typography>
              
              <Grid container spacing={2}>
                <Grid size={6}>
                  <TextField fullWidth label="First Name" name="first_name" value={formData.first_name} onChange={handleChange} required sx={modernInput} />
                </Grid>
                <Grid size={6}>
                  <TextField fullWidth label="Last Name" name="last_name" value={formData.last_name} onChange={handleChange} required sx={modernInput} />
                </Grid>
                <Grid size={12}>
                  <TextField fullWidth label="Middle Name (Optional)" name="middle_name" value={formData.middle_name} onChange={handleChange} sx={modernInput} />
                </Grid>
              </Grid>

              <Typography variant="overline" sx={{ color: '#3b82f6', fontWeight: 800, letterSpacing: 2, mt: 3, mb: 1 }}>
                Contact & Identity
              </Typography>

              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', mb: 1.5, ml: 1, fontWeight: 600, fontSize: '0.75rem' }}>DATE OF BIRTH</Typography>
                <Grid container spacing={1.5}>
                  <Grid size={5}>
                    <TextField fullWidth select label="Month" value={formData.date_of_birth.split('-')[1] || ''} onChange={(e) => {
                      const parts = formData.date_of_birth.split('-');
                      const year = parts[0] || '1990';
                      const day = parts[2] || '01';
                      setFormData(prev => ({ ...prev, date_of_birth: `${year}-${e.target.value}-${day}` }));
                    }} sx={modernInput}>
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
                    }} sx={modernInput}>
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
                    }} sx={modernInput}>
                      {Array.from({ length: 100 }, (_, i) => (new Date().getFullYear() - i).toString()).map(y => (
                        <MenuItem key={y} value={y}>{y}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                </Grid>
              </Box>

              <Grid container spacing={2}>
                <Grid size={6}>
                  <TextField fullWidth select label="Gender" name="gender" value={formData.gender} onChange={handleChange} required sx={modernInput}>
                    {GENDER_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={6}>
                  <TextField fullWidth label="Phone" name="phone_number" value={formData.phone_number} onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 11);
                    setFormData({ ...formData, phone_number: val });
                  }} slotProps={{ htmlInput: { maxLength: 11, inputMode: 'numeric' } }} required sx={modernInput} />
                </Grid>
              </Grid>

              <Typography variant="overline" sx={{ color: '#3b82f6', fontWeight: 800, letterSpacing: 2, mt: 3, mb: 1 }}>
                Permanent Address
              </Typography>
              
              <Box sx={{ mb: 4 }}>
                <PhilippineAddressSelector onAddressChange={(addr) => {
                  const formatted = `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`;
                  setFormData({ ...formData, address: formatted });
                }} />
              </Box>

              <Button
                onClick={handleSubmit} variant="contained" fullWidth disabled={loading}
                sx={{
                  py: 2, borderRadius: 3, bgcolor: '#2563EB', textTransform: 'none', fontWeight: 700, fontSize: '1rem',
                  boxShadow: '0 8px 24px rgba(37, 99, 235, 0.4)',
                  '&:hover': { bgcolor: '#1D4ED8', transform: 'translateY(-1px)' },
                  transition: 'all 0.2s ease'
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Complete Setup'}
              </Button>
            </Box>
          </Box>

          {/* RIGHT PANEL: Branding & Visual */}
          <Box sx={{
            flex: 0.8,
            position: 'relative',
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'center',
            p: 6,
            overflow: 'hidden',
            bgcolor: '#0a0f1d',
            borderLeft: '1px solid rgba(255,255,255,0.05)'
          }}>
            {/* Background Visual */}
            <Box 
              component="img" 
              src="/profile_completion_visual_1777124301970.png" 
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.4, mixBlendMode: 'overlay' }} 
            />
            
            <Fade in timeout={1200}>
              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Box sx={{ 
                  width: 56, height: 56, bgcolor: '#2563eb', borderRadius: '16px', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 4,
                  boxShadow: '0 0 40px rgba(37, 99, 235, 0.5)'
                }}>
                  <Typography variant="h4">✨</Typography>
                </Box>
                
                <Typography variant="h3" sx={{ fontWeight: 900, color: 'white', mb: 2, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                  Start Your <br/> Journey.
                </Typography>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)', mb: 6, lineHeight: 1.7 }}>
                  One step away from personalized digital healthcare. Complete your profile to access your dashboard.
                </Typography>

                <Stack spacing={3}>
                  {[
                    { icon: '🔒', text: 'Secure Encryption', sub: 'Your data is safe' },
                    { icon: '👩‍⚕️', text: 'Verified Care', sub: 'Expert medical staff' },
                    { icon: '⚡', text: 'Live Tracking', sub: 'No more waiting' }
                  ].map((item, idx) => (
                    <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                      <Box sx={{ width: 44, height: 44, borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                        {item.icon}
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ color: 'white', fontWeight: 700 }}>{item.text}</Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>{item.sub}</Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Fade>

            {/* Subtle Gradient Overlay */}
            <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 70% 30%, rgba(59,130,246,0.1), transparent 70%)', pointerEvents: 'none' }} />
          </Box>

        </Paper>
      </Fade>
    </Box>
  );
}
