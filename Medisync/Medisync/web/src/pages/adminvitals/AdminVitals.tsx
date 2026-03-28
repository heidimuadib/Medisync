import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  TextField,
  Typography,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import {
  AdminPatientVital,
  AdminVitalsPatient,
  AdminVitalsPayload,
  createAdminPatientVitals,
  fetchAdminPatientVitalsHistory,
  fetchAdminVitalsPatients,
} from '../../services/adminVitals.service';
import PatientListPanel from './components/PatientListPanel';
import VitalsHistoryPanel from './components/VitalsHistoryPanel';
import { getPatientDisplayName, normalizePatient } from './utils';

function RecordVitalsDialog({
  open,
  onClose,
  onSubmit,
  loading,
  patientName,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: AdminVitalsPayload) => Promise<void>;
  loading: boolean;
  patientName: string;
}) {
  const [form, setForm] = useState<Record<keyof AdminVitalsPayload, string>>({
    weight_kg: '',
    height_cm: '',
    systolic_bp: '',
    diastolic_bp: '',
    temperature_c: '',
    heart_rate_bpm: '',
    respiratory_rate_bpm: '',
    oxygen_saturation_pct: '',
    pain_scale: '',
    blood_glucose: '',
    notes: '',
  });
  const [showOptional, setShowOptional] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setForm({
        weight_kg: '',
        height_cm: '',
        systolic_bp: '',
        diastolic_bp: '',
        temperature_c: '',
        heart_rate_bpm: '',
        respiratory_rate_bpm: '',
        oxygen_saturation_pct: '',
        pain_scale: '',
        blood_glucose: '',
        notes: '',
      });
      setShowOptional(false);
      setError(null);
    }
  }, [open]);

  const parseNumber = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    if (Number.isNaN(num)) {
      return Number.NaN;
    }
    return num;
  };

  const handleSubmit = async () => {
    setError(null);
    const payload: AdminVitalsPayload = {
      weight_kg: parseNumber(form.weight_kg),
      height_cm: parseNumber(form.height_cm),
      systolic_bp: parseNumber(form.systolic_bp),
      diastolic_bp: parseNumber(form.diastolic_bp),
      temperature_c: parseNumber(form.temperature_c),
      heart_rate_bpm: parseNumber(form.heart_rate_bpm),
      respiratory_rate_bpm: parseNumber(form.respiratory_rate_bpm),
      oxygen_saturation_pct: parseNumber(form.oxygen_saturation_pct),
      pain_scale: parseNumber(form.pain_scale),
      blood_glucose: parseNumber(form.blood_glucose),
      notes: form.notes.trim() ? form.notes.trim() : null,
    };

    const hasInvalidNumber = Object.entries(payload).some(([key, value]) => {
      if (key === 'notes') return false;
      return value === Number.NaN;
    });
    if (hasInvalidNumber) {
      setError('Please enter valid numeric values.');
      return;
    }

    const hasAnyValue = Object.entries(payload).some(([key, value]) => {
      if (key === 'notes') {
        return value != null && value !== '';
      }
      return value != null;
    });

    if (!hasAnyValue) {
      setError('Enter at least one measurement or note.');
      return;
    }

    const normalizedPayload: AdminVitalsPayload = {
      weight_kg: payload.weight_kg === Number.NaN ? null : payload.weight_kg,
      height_cm: payload.height_cm === Number.NaN ? null : payload.height_cm,
      systolic_bp: payload.systolic_bp === Number.NaN ? null : payload.systolic_bp,
      diastolic_bp: payload.diastolic_bp === Number.NaN ? null : payload.diastolic_bp,
      temperature_c: payload.temperature_c === Number.NaN ? null : payload.temperature_c,
      heart_rate_bpm: payload.heart_rate_bpm === Number.NaN ? null : payload.heart_rate_bpm,
      respiratory_rate_bpm: payload.respiratory_rate_bpm === Number.NaN ? null : payload.respiratory_rate_bpm,
      oxygen_saturation_pct: payload.oxygen_saturation_pct === Number.NaN ? null : payload.oxygen_saturation_pct,
      pain_scale: payload.pain_scale === Number.NaN ? null : payload.pain_scale,
      blood_glucose: payload.blood_glucose === Number.NaN ? null : payload.blood_glucose,
      notes: payload.notes ?? null,
    };

    await onSubmit(normalizedPayload);
  };

  const calculateBMI = () => {
    const w = parseFloat(form.weight_kg);
    const h = parseFloat(form.height_cm);
    if (w > 0 && h > 0) {
      const bmi = w / Math.pow(h / 100, 2);
      return bmi.toFixed(2);
    }
    return null;
  };

  const bmiValue = calculateBMI();
  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: '#3b82f6' };
    if (bmi < 25) return { label: 'Normal', color: '#10b981' };
    if (bmi < 30) return { label: 'Overweight', color: '#f59e0b' };
    return { label: 'Obese', color: '#ef4444' };
  };

  const handleChange = (field: keyof AdminVitalsPayload) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        px: 3,
        py: 2.5
      }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>Record Vitals</Typography>
          <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>{patientName}</Typography>
        </Box>
        <IconButton onClick={onClose} disabled={loading} size="small" sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3 }}>
        {error ? <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }}>{error}</Alert> : null}
        <Grid container spacing={2.5}>
          <Grid item xs={6}>
            <TextField
              label="Weight (kg)"
              value={form.weight_kg}
              onChange={handleChange('weight_kg')}
              type="number"
              fullWidth
              inputProps={{ min: 0, step: '0.1' }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Height (cm)"
              value={form.height_cm}
              onChange={handleChange('height_cm')}
              type="number"
              fullWidth
              inputProps={{ min: 0, step: '0.1' }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
          </Grid>
          <Grid item xs={12}>
            <Box sx={{ 
              p: 2, 
              borderRadius: '16px', 
              bgcolor: bmiValue ? 'rgba(59, 130, 246, 0.05)' : '#f8fafc', 
              border: bmiValue ? '1px solid rgba(59, 130, 246, 0.1)' : '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'all 0.3s ease'
            }}>
              <Box>
                <Typography variant="caption" sx={{ color: bmiValue ? '#3b82f6' : '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Calculated BMI
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: bmiValue ? '#1e293b' : '#9ca3af', fontStyle: bmiValue ? 'normal' : 'italic' }}>
                  {bmiValue || 'Enter weight & height to calculate'}
                </Typography>
              </Box>
              {bmiValue && (
                <Chip 
                  label={getBMICategory(parseFloat(bmiValue || '0')).label}
                  size="small"
                  sx={{ 
                    bgcolor: getBMICategory(parseFloat(bmiValue || '0')).color, 
                    color: 'white', 
                    fontWeight: 700 
                  }}
                />
              )}
            </Box>
          </Grid>
          <Grid item xs={12}>
            <Typography variant="caption" sx={{ color: '#f43f5e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1, display: 'block' }}>
              Blood Pressure (mmHg)
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <TextField
                label="Systolic"
                value={form.systolic_bp}
                onChange={handleChange('systolic_bp')}
                type="number"
                fullWidth
                inputProps={{ min: 0 }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    bgcolor: '#fff1f2',
                    '& fieldset': { borderColor: '#ffe4e6' },
                    '&:hover fieldset': { borderColor: '#fecdd3' },
                    '&.Mui-focused fieldset': { borderColor: '#f43f5e' },
                  }
                }}
              />
              <Typography sx={{ color: '#f43f5e', fontWeight: 800 }}>/</Typography>
              <TextField
                label="Diastolic"
                value={form.diastolic_bp}
                onChange={handleChange('diastolic_bp')}
                type="number"
                fullWidth
                inputProps={{ min: 0 }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    bgcolor: '#fff1f2',
                    '& fieldset': { borderColor: '#ffe4e6' },
                    '&:hover fieldset': { borderColor: '#fecdd3' },
                    '&.Mui-focused fieldset': { borderColor: '#f43f5e' },
                  }
                }}
              />
            </Box>
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Temperature (°C)"
              value={form.temperature_c}
              onChange={handleChange('temperature_c')}
              type="number"
              fullWidth
              inputProps={{ step: '0.1' }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#fff7ed',
                  '& fieldset': { borderColor: '#ffedd5' },
                  '&:hover fieldset': { borderColor: '#fed7aa' },
                  '&.Mui-focused fieldset': { borderColor: '#f97316' },
                }
              }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Heart Rate (bpm)"
              value={form.heart_rate_bpm}
              onChange={handleChange('heart_rate_bpm')}
              type="number"
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#fef2f2',
                  '& fieldset': { borderColor: '#fee2e2' },
                  '&:hover fieldset': { borderColor: '#fecaca' },
                  '&.Mui-focused fieldset': { borderColor: '#ef4444' },
                }
              }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Respiratory Rate"
              value={form.respiratory_rate_bpm}
              onChange={handleChange('respiratory_rate_bpm')}
              type="number"
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f0f9ff',
                  '& fieldset': { borderColor: '#e0f2fe' },
                  '&:hover fieldset': { borderColor: '#bae6fd' },
                  '&.Mui-focused fieldset': { borderColor: '#0ea5e9' },
                }
              }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Oxygen Saturation (%)"
              value={form.oxygen_saturation_pct}
              onChange={handleChange('oxygen_saturation_pct')}
              type="number"
              fullWidth
              inputProps={{ min: 0, max: 100, step: '0.1' }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f0fdf4',
                  '& fieldset': { borderColor: '#dcfce7' },
                  '&:hover fieldset': { borderColor: '#bbf7d0' },
                  '&.Mui-focused fieldset': { borderColor: '#22c55e' },
                }
              }}
            />
          </Grid>
          
          <Grid item xs={12}>
            <Button 
              onClick={() => setShowOptional(!showOptional)}
              size="small"
              sx={{ 
                textTransform: 'none', 
                color: showOptional ? '#dc2626' : '#3b82f6', 
                fontWeight: 600,
                bgcolor: showOptional ? 'rgba(220, 38, 38, 0.05)' : 'rgba(59, 130, 246, 0.05)',
                px: 2,
                borderRadius: '10px',
                '&:hover': { bgcolor: showOptional ? 'rgba(220, 38, 38, 0.1)' : 'rgba(59, 130, 246, 0.1)' }
              }}
            >
              {showOptional ? '- Hide Optional Clinical Inputs' : '+ Add Optional Clinical Inputs (Pain Scale, Glucose)'}
            </Button>
          </Grid>
          
          {showOptional && (
            <>
              <Grid item xs={6}>
                <TextField
                  label="Pain Scale (0-10)"
                  value={form.pain_scale}
                  onChange={handleChange('pain_scale')}
                  type="number"
                  fullWidth
                  inputProps={{ min: 0, max: 10, step: '1' }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      bgcolor: '#fef3f2',
                      '& fieldset': { borderColor: '#fee2e2' },
                      '&:hover fieldset': { borderColor: '#fecaca' },
                      '&.Mui-focused fieldset': { borderColor: '#ef4444' },
                    }
                  }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Blood Glucose (mg/dL)"
                  value={form.blood_glucose}
                  onChange={handleChange('blood_glucose')}
                  type="number"
                  fullWidth
                  inputProps={{ min: 0, step: '0.1' }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      bgcolor: '#f0fdf4',
                      '& fieldset': { borderColor: '#dcfce7' },
                      '&:hover fieldset': { borderColor: '#bbf7d0' },
                      '&.Mui-focused fieldset': { borderColor: '#16a34a' },
                    }
                  }}
                />
              </Grid>
            </>
          )}

          <Grid item xs={12}>
            <TextField
              label="Notes"
              value={form.notes}
              onChange={handleChange('notes')}
              multiline
              minRows={3}
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: '#f8fafc',
                  '& fieldset': { borderColor: '#e2e8f0' },
                  '&:hover fieldset': { borderColor: '#cbd5e1' },
                  '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
                }
              }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, pt: 1, borderTop: '1px solid rgba(226, 232, 240, 0.8)' }}>
        <Button
          onClick={onClose}
          disabled={loading}
          sx={{
            borderRadius: '10px',
            color: '#64748b',
            fontWeight: 600,
            textTransform: 'none',
            px: 2
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          sx={{
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            textTransform: 'none',
            fontWeight: 600,
            px: 3
          }}
        >
          {loading ? 'Saving...' : 'Save Vitals'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminVitals() {
  const [patients, setPatients] = useState<AdminVitalsPatient[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [patientsError, setPatientsError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const [vitals, setVitals] = useState<AdminPatientVital[]>([]);
  const [loadingVitals, setLoadingVitals] = useState(false);
  const [vitalsError, setVitalsError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [savingVitals, setSavingVitals] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId),
    [patients, selectedPatientId]
  );

  const loadPatients = useCallback(async (search?: string) => {
    setLoadingPatients(true);
    setPatientsError(null);
    try {
      const response = await fetchAdminVitalsPatients(search);
      const list = (response.patients ?? []).map(normalizePatient);

      const selfByUserId = new Map<string, AdminVitalsPatient>();
      const selfByEmail = new Map<string, AdminVitalsPatient>();

      for (const p of list) {
        if (p.relationship_to_user === 'SELF') {
          if (p.user_id) selfByUserId.set(String(p.user_id), p);
          if (p.email) selfByEmail.set(String(p.email).toLowerCase(), p);
        }
      }

      const enriched = list.map((p) => {
        if (p.relationship_to_user && p.relationship_to_user !== 'SELF') {
          const hasPrimary = Boolean((p.primary_first_name && p.primary_first_name.trim()) || (p.primary_last_name && p.primary_last_name.trim()));
          if (!hasPrimary) {
            let primary: AdminVitalsPatient | undefined;
            if (p.user_id && selfByUserId.has(String(p.user_id))) {
              primary = selfByUserId.get(String(p.user_id));
            } else if (p.email && selfByEmail.has(String(p.email).toLowerCase())) {
              primary = selfByEmail.get(String(p.email).toLowerCase());
            }
            if (primary) {
              return {
                ...p,
                primary_first_name: primary.first_name || p.primary_first_name || null,
                primary_last_name: primary.last_name || p.primary_last_name || null,
                primary_email: primary.email || (p as any).primary_email || null,
              } as AdminVitalsPatient;
            }
          }
        }
        return p;
      });

      setPatients(enriched);
      setSelectedPatientId((prev) => {
        if (prev && enriched.some((patient) => patient.id === prev)) {
          return prev;
        }
        return enriched.length > 0 ? enriched[0].id : null;
      });
    } catch (error: any) {
      console.error('Failed to load patients', error);
      setPatientsError(error?.response?.data?.message || error?.message || 'Failed to load patients');
      setPatients([]);
      setSelectedPatientId(null);
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    loadPatients('');
  }, [loadPatients]);

  useEffect(() => {
    const handle = setTimeout(() => {
      loadPatients(searchTerm.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [searchTerm, loadPatients]);

  const loadVitals = useCallback(async (patientId: string | null) => {
    if (!patientId) {
      setVitals([]);
      return;
    }
    setLoadingVitals(true);
    setVitalsError(null);
    try {
      const response = await fetchAdminPatientVitalsHistory(patientId);
      setVitals(response.vitals ?? []);
    } catch (error: any) {
      console.error('Failed to load vitals', error);
      setVitalsError(error?.response?.data?.message || error?.message || 'Failed to load vitals');
      setVitals([]);
    } finally {
      setLoadingVitals(false);
    }
  }, []);

  useEffect(() => {
    loadVitals(selectedPatientId);
  }, [selectedPatientId, loadVitals]);

  const handleCreateVitals = useCallback(async (payload: AdminVitalsPayload) => {
    if (!selectedPatientId) return;
    setSavingVitals(true);
    setFeedback(null);
    try {
      await createAdminPatientVitals(selectedPatientId, payload);
      setFeedback({ type: 'success', message: 'Vitals recorded successfully.' });
      setDialogOpen(false);
      await loadVitals(selectedPatientId);
    } catch (error: any) {
      console.error('Failed to create vitals', error);
      setFeedback({ type: 'error', message: error?.response?.data?.message || error?.message || 'Failed to record vitals' });
    } finally {
      setSavingVitals(false);
    }
  }, [selectedPatientId, loadVitals]);

  return (
    <Container
      maxWidth="xl"
      disableGutters
      sx={{
        py: 3,
        px: { xs: 2, lg: 3 },
        height: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
        position: 'relative',
        background: '#f0f4f8', // Fallback
      }}
    >
      {/* Futuristic Animated Background */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 20s infinite ease-in-out',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(14,165,233,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 25s infinite ease-in-out reverse',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '40%',
          left: '40%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, rgba(139,92,246,0) 70%)',
          filter: 'blur(50px)',
          animation: 'pulse 15s infinite ease-in-out',
        }} />
      </Box>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 20px); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}
      </style>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: { xs: 2.5, md: 3 },
          height: '100%',
          overflow: 'hidden',
          zIndex: 1,
          position: 'relative',
        }}
      >
        <Box
          sx={{
            flexShrink: 0,
            width: { xs: '100%', md: 380, lg: 420 },
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <PatientListPanel
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelect={setSelectedPatientId}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            loading={loadingPatients}
          />
          {patientsError ? (
            <Alert severity="error" sx={{ mt: 2 }}>{patientsError}</Alert>
          ) : null}
        </Box>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <VitalsHistoryPanel
            patient={selectedPatient}
            vitals={vitals}
            loading={loadingVitals}
            error={vitalsError}
            onAddVitals={() => setDialogOpen(true)}
            onRefresh={() => loadVitals(selectedPatientId)}
          />
        </Box>
      </Box>

      {feedback ? (
        <Box sx={{ mt: 3 }}>
          <Alert severity={feedback.type} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        </Box>
      ) : null}

      <RecordVitalsDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleCreateVitals}
        loading={savingVitals}
        patientName={getPatientDisplayName(selectedPatient)}
      />
    </Container>
  );
}
