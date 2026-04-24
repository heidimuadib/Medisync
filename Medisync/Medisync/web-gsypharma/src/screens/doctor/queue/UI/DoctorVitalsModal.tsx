import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, Box, Typography, Grid,
  Stack, IconButton, CircularProgress, alpha
} from '@mui/material';
import { X, Activity, Calendar, User } from 'lucide-react';
import api from '../../../../api';

interface VitalsEntry {
  id: string;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  heart_rate_bpm: number | null;
  respiratory_rate_bpm: number | null;
  temperature_c: number | null;
  oxygen_saturation_pct: number | null;
  weight_kg: number | null;
  height_cm: number | null;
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
      const response = await api.get(`/doctor/patients/${patientId}/vitals`);
      setVitalsHistory(response.data.vitals || []);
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
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: alpha('#3b82f6', 0.1), color: '#3b82f6' }}>
            <Activity size={24} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Latest Clinical Vitals</Typography>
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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #10b981', pl: 2 }}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#10b981' }}>
                  {new Date(latest.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })},{' '}
                  {new Date(latest.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <User size={12} /> Recorded by Staff
                </Typography>
              </Box>
            </Box>

            {/* LATEST SUMMARY BOXES */}
            <Grid container spacing={2}>
              {[
                { label: 'BLOOD PRESSURE', value: latest.systolic_bp ? `${latest.systolic_bp}/${latest.diastolic_bp || 'null'}` : '-', color: '#ef4444' },
                { label: 'HEART RATE', value: latest.heart_rate_bpm ? latest.heart_rate_bpm.toString() : '-', color: '#f97316' },
                { label: 'TEMPERATURE', value: latest.temperature_c ? `${latest.temperature_c}°C` : '-', color: '#f59e0b' },
                { label: 'SPO₂', value: latest.oxygen_saturation_pct ? `${latest.oxygen_saturation_pct}%` : '-', color: '#06b6d4' },
                { label: 'RESP. RATE', value: latest.respiratory_rate_bpm ? latest.respiratory_rate_bpm.toString() : '-', color: '#10b981' },
                { label: 'WEIGHT', value: latest.weight_kg ? `${latest.weight_kg}kg` : '-', color: '#3b82f6' },
                { label: 'HEIGHT', value: latest.height_cm ? `${latest.height_cm}cm` : '-', color: '#6366f1' },
                { label: 'BMI', value: latest.weight_kg && latest.height_cm ? (latest.weight_kg / Math.pow(latest.height_cm / 100, 2)).toFixed(1) : '-', color: '#8b5cf6' },
              ].map((stat, i) => (
                <Grid size={{ xs: 12, sm: 3 }} key={i}>
                  <Box sx={{
                    p: 2.5, borderRadius: 3, bgcolor: alpha('#fff', 0.03), border: `1px solid rgba(255,255,255,0.05)`,
                    display: 'flex', flexDirection: 'column', gap: 1
                  }}>
                    <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, lineHeight: 1 }}>{stat.label}</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: stat.color }}>{stat.value}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            {/* NOTES BOX */}
            <Box sx={{
              p: 2.5, borderRadius: 3, bgcolor: alpha('#fff', 0.03), border: `1px solid rgba(255,255,255,0.05)`,
              borderLeft: `4px solid #8b5cf6`, display: 'flex', flexDirection: 'column', gap: 1
            }}>
              <Typography variant="overline" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, lineHeight: 1 }}>NOTES</Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, color: '#fff' }}>{latest.notes || 'none'}</Typography>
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
