import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, Box, Typography,
  Stack, IconButton, CircularProgress,
} from '@mui/material';
import { X, Activity, Calendar, User } from 'lucide-react';
import api from '../../../../api';

/**
 * Doctor vitals modal — plain white dialog. All eight vitals are a
 * plain labelled list; no per-vital colour. Values come only from the
 * endpoint; a missing value renders as a dash.
 */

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

  const vitals = latest
    ? [
        { label: 'Blood Pressure', value: latest.systolic_bp ? `${latest.systolic_bp}/${latest.diastolic_bp || 'null'}` : '-' },
        { label: 'Heart Rate', value: latest.heart_rate_bpm ? `${latest.heart_rate_bpm} bpm` : '-' },
        { label: 'Temperature', value: latest.temperature_c ? `${latest.temperature_c}°C` : '-' },
        { label: 'SpO₂', value: latest.oxygen_saturation_pct ? `${latest.oxygen_saturation_pct}%` : '-' },
        { label: 'Respiratory rate', value: latest.respiratory_rate_bpm ? `${latest.respiratory_rate_bpm} /min` : '-' },
        { label: 'Weight', value: latest.weight_kg ? `${latest.weight_kg} kg` : '-' },
        { label: 'Height', value: latest.height_cm ? `${latest.height_cm} cm` : '-' },
        {
          label: 'BMI',
          value:
            latest.weight_kg && latest.height_cm
              ? (latest.weight_kg / Math.pow(latest.height_cm / 100, 2)).toFixed(1)
              : '-',
        },
      ]
    : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '6px',
            background: '#ffffff',
            backgroundImage: 'none',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
            overflow: 'hidden'
          }
        }
      }}
    >
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Box sx={{ p: 1, borderRadius: '6px', border: '1px solid #e2e8f0', color: '#3b82f6', display: 'flex' }}>
            <Activity size={24} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Latest clinical vitals</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>{patientName}</Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} sx={{ color: 'text.secondary' }} aria-label="Close">
          <X size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4 }}>
        {loading ? (
          <Box sx={{ py: 10, textAlign: 'center' }}>
            <CircularProgress sx={{ color: '#3b82f6' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
              Loading vitals…
            </Typography>
          </Box>
        ) : vitalsHistory.length > 0 && latest ? (
          <Stack spacing={4}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #3b82f6', pl: 2 }}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>
                  {new Date(latest.recorded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })},{' '}
                  {new Date(latest.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <User size={12} /> Recorded by Staff
                </Typography>
              </Box>
            </Box>

            <Box
              component="ul"
              aria-label="Latest vitals"
              sx={{ listStyle: 'none', m: 0, p: 0 }}
            >
              {vitals.map((stat) => (
                <Box
                  component="li"
                  key={stat.label}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 2,
                    py: 1,
                    borderBottom: '1px solid #e2e8f0',
                    '&:last-child': { borderBottom: 'none' },
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {stat.label}
                  </Typography>
                  <Typography sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {stat.value}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Box sx={{
              p: 2.5, borderRadius: '6px', border: '1px solid #e2e8f0',
              borderLeft: '4px solid #3b82f6', display: 'flex', flexDirection: 'column', gap: 1
            }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 800 }}>Notes</Typography>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>{latest.notes || 'none'}</Typography>
            </Box>
          </Stack>
        ) : (
          <Box sx={{ py: 10, textAlign: 'center' }}>
            <Calendar size={48} style={{ marginBottom: 16 }} />
            <Typography variant="body1">No clinical vital history found for this patient.</Typography>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
