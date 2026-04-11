import React from 'react';
import { Box, Grid, Stack, Typography, TextField, Button, Avatar, Divider, useTheme } from '@mui/material';
import { Activity, Thermometer, Droplets, Heart, Save, History, Search } from 'lucide-react';
import { useVitalsState } from '../brain/useVitalsState';
import { getGlassStyle, getSubtle } from '../UI/glassStyles';

export const VitalsDirector: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const glass = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  const {
    searchQuery,
    setSearchQuery,
    vitalsForm,
    handleInputChange,
    handleSave,
    history
  } = useVitalsState();

  return (
    <Box sx={{ p: 4, height: '100vh', display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* Header */}
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -2 }}>Vitals Entry</Typography>
        <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>GSY Pharma Clinical Data Capture</Typography>
      </Box>

      <Grid container spacing={4} sx={{ flex: 1, minHeight: 0 }}>
        {/* Left: Input Form */}
        <Grid xs={12} lg={7} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ ...glass, p: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>
            <Stack spacing={4}>
              {/* Patient Lookup */}
              <Box>
                <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5 }}>PATIENT SELECTION</Typography>
                <TextField 
                  fullWidth
                  placeholder="Scan QR or Search Patient ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: <Search size={20} style={{ marginRight: 12, opacity: 0.5 }} />,
                    sx: { borderRadius: 3, bgcolor: subtle(0.04), border: 'none', mt: 1.5 }
                  }}
                />
              </Box>

              <Divider sx={{ borderStyle: 'dashed' }} />

              {/* Vitals Grid */}
              <Box>
                <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 2, display: 'block' }}>CLINICAL PARAMETERS</Typography>
                <Grid container spacing={3}>
                  <Grid xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Blood Pressure (mmHg)" placeholder="120/80" 
                      value={vitalsForm.bp} onChange={(e) => handleInputChange('bp', e.target.value)}
                      InputProps={{ startAdornment: <Activity size={18} style={{ marginRight: 8, color: '#3b82f6' }} /> }}
                    />
                  </Grid>
                  <Grid xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Pulse Rate (BPM)" placeholder="72" 
                      value={vitalsForm.pulse} onChange={(e) => handleInputChange('pulse', e.target.value)}
                      InputProps={{ startAdornment: <Heart size={18} style={{ marginRight: 8, color: '#ef4444' }} /> }}
                    />
                  </Grid>
                  <Grid xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Temperature (°C)" placeholder="36.5" 
                      value={vitalsForm.temp} onChange={(e) => handleInputChange('temp', e.target.value)}
                      InputProps={{ startAdornment: <Thermometer size={18} style={{ marginRight: 8, color: '#f59e0b' }} /> }}
                    />
                  </Grid>
                  <Grid xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Oxygen SpO2 (%)" placeholder="98" 
                      value={vitalsForm.spo2} onChange={(e) => handleInputChange('spo2', e.target.value)}
                      InputProps={{ startAdornment: <Droplets size={18} style={{ marginRight: 8, color: '#06b6d4' }} /> }}
                    />
                  </Grid>
                </Grid>
              </Box>

              <Button 
                variant="contained" 
                startIcon={<Save size={20} />}
                onClick={handleSave}
                sx={{ 
                  py: 2, borderRadius: 3, fontWeight: 900, bgcolor: 'primary.main',
                  boxShadow: '0 8px 32px rgba(59,130,246,0.3)', mt: 2
                }}>
                RECORD VITALS
              </Button>
            </Stack>
          </Box>
        </Grid>

        {/* Right: History Feed */}
        <Grid xs={12} lg={5} sx={{ height: '100%' }}>
            <Box sx={{ ...glass, p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
               <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: 1.5, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                 <History size={16} /> RECENT CAPTURES
               </Typography>
               <Stack spacing={2.5} sx={{ overflowY: 'auto', flex: 1, pr: 1 }}>
                 {history.map(record => (
                   <Box key={record.id} sx={{ p: 2, borderRadius: 3, bgcolor: subtle(0.03), border: `1px solid ${subtle(0.04)}` }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                         <Box>
                           <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{record.patientName}</Typography>
                           <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Ticket: {record.ticketNumber} • {record.timestamp}</Typography>
                         </Box>
                         <Typography variant="body2" sx={{ fontWeight: 900, color: 'primary.main' }}>{record.bloodPressure}</Typography>
                      </Stack>
                   </Box>
                 ))}
               </Stack>
            </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default VitalsDirector;
