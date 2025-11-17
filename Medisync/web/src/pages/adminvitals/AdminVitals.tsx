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
    notes: '',
  });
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
        notes: '',
      });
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
      notes: payload.notes ?? null,
    };

    await onSubmit(normalizedPayload);
  };

  const handleChange = (field: keyof AdminVitalsPayload) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Record vitals</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>{patientName}</Typography>
        </Box>
        <IconButton onClick={onClose} disabled={loading}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <TextField
              label="Weight (kg)"
              value={form.weight_kg}
              onChange={handleChange('weight_kg')}
              type="number"
              fullWidth
              inputProps={{ min: 0, step: '0.1' }}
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
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Systolic BP"
              value={form.systolic_bp}
              onChange={handleChange('systolic_bp')}
              type="number"
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Diastolic BP"
              value={form.diastolic_bp}
              onChange={handleChange('diastolic_bp')}
              type="number"
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Temperature (°C)"
              value={form.temperature_c}
              onChange={handleChange('temperature_c')}
              type="number"
              fullWidth
              inputProps={{ step: '0.1' }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Heart Rate (bpm)"
              value={form.heart_rate_bpm}
              onChange={handleChange('heart_rate_bpm')}
              type="number"
              fullWidth
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Respiratory Rate"
              value={form.respiratory_rate_bpm}
              onChange={handleChange('respiratory_rate_bpm')}
              type="number"
              fullWidth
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
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Notes"
              value={form.notes}
              onChange={handleChange('notes')}
              multiline
              minRows={3}
              fullWidth
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? 'Saving...' : 'Save'}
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
      }}
    >
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: { xs: 2.5, md: 0 },
          height: '100%',
          overflow: 'hidden',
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
