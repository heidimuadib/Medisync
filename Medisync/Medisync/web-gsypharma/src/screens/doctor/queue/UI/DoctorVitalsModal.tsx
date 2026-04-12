import React, { useState, useEffect } from 'react';
import { 
  Dialog, DialogContent, Box, Typography, Grid, 
  Chip, Divider, Stack, IconButton, CircularProgress, alpha, useTheme, Table, TableBody, TableCell, TableHead, TableRow
} from '@mui/material';
import { X, Activity, Thermometer, Droplets, Heart, Wind, TrendingUp, Calendar } from 'lucide-react';
import api from '../../../../api';

interface VitalsEntry {
  id: string;
  blood_pressure: string;
  heart_rate: string;
  temperature: string;
  oxygen_saturation: string;
  weight: string;
  height: string;
  recorded_at: string;
  notes?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  patientId: string | null;
  patientName: string;
}

export const DoctorVitalsModal: React.FC<Props> = ({ open, onClose, patientId, patientName }) => {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [vitalsHistory, setVitalsHistory] = useState<VitalsEntry[]>([]);

  useEffect(() => {
    if (open && patientId) {
      fetchVitals();
    }
  }, [open, patientId]);

  const fetchVitals = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/staff/patients/${patientId}/vitals`);
      setVitalsHistory(response.data || []);
    } catch (err) {
      console.error('Failed to fetch vitals history:', err);
    } finally {
      setLoading(false);
    }
  };

  const latest = vitalsHistory[0] || null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: 6,
            background: '#0f172a',
            backgroundImage: 'radial-gradient(at 0% 0%, rgba(59, 130, 246, 0.05) 0, transparent 50%), radial-gradient(at 50% 0%, rgba(139, 92, 246, 0.05) 0, transparent 50%)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 24px 70px rgba(0,0,0,0.5)',
            color: '#fff',
            overflow: 'hidden'
          }
        }
      }}
    >
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6' }}>
            <Activity size={24} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Clinical Vitals History</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>{patientName}</Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4 }}>
        {loading ? (
          <Box sx={{ py: 10, textAlign: 'center' }}>
            <CircularProgress sx={{ color: '#3b82f6' }} />
          </Box>
        ) : vitalsHistory.length > 0 ? (
          <Stack spacing={4}>
            {/* LATEST SUMMARY BOXES */}
            <Grid container spacing={2}>
              {[
                { label: 'Blood Pressure', value: latest.blood_pressure, icon: <TrendingUp size={18} />, color: '#ef4444' },
                { label: 'Heart Rate', value: `${latest.heart_rate} BPM`, icon: <Heart size={18} />, color: '#3b82f6' },
                { label: 'Oxygen (SpO2)', value: `${latest.oxygen_saturation}%`, icon: <Wind size={18} />, color: '#10b981' },
                { label: 'Temperature', value: `${latest.temperature}°C`, icon: <Thermometer size={18} />, color: '#f59e0b' },
              ].map((stat, i) => (
                <Grid item xs={12} sm={3} key={i}>
                  <Box sx={{ 
                    p: 2.5, borderRadius: 4, bgcolor: alpha(stat.color, 0.05), border: `1px solid ${alpha(stat.color, 0.1)}`,
                    display: 'flex', flexDirection: 'column', gap: 1
                  }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ color: stat.color }}>
                      {stat.icon}
                      <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1 }}>{stat.label}</Typography>
                    </Stack>
                    <Typography variant="h5" sx={{ fontWeight: 900 }}>{stat.value}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            {/* HISTORY TABLE */}
            <Box>
              <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 900, mb: 2, display: 'block' }}>RECORD HISTORY</Typography>
              <Box sx={{ borderRadius: 4, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha('#fff', 0.02) }}>
                    <TableRow>
                      <TableCell sx={{ color: 'text.secondary', fontWeight: 800, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>DATE & TIME</TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontWeight: 800, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>BP</TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontWeight: 800, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>HR</TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontWeight: 800, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>TEMP</TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontWeight: 800, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>SpO2</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {vitalsHistory.map((v) => (
                      <TableRow key={v.id} sx={{ '&:hover': { bgcolor: alpha('#fff', 0.01) } }}>
                        <TableCell sx={{ color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          {new Date(v.recorded_at).toLocaleDateString()} {new Date(v.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell sx={{ color: '#ef4444', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{v.blood_pressure}</TableCell>
                        <TableCell sx={{ color: '#3b82f6', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{v.heart_rate}</TableCell>
                        <TableCell sx={{ color: '#f59e0b', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{v.temperature}</TableCell>
                        <TableCell sx={{ color: '#10b981', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{v.oxygen_saturation}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Box>
          </Stack>
        ) : (
          <Box sx={{ py: 10, textAlign: 'center', opacity: 0.5 }}>
            <Calendar size={48} style={{ marginBottom: 16 }} />
            <Typography variant="body1">No clinical vital history found for this patient.</Typography>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
