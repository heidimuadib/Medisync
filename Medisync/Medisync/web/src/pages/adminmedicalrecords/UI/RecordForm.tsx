import React, { useEffect, useState, useMemo } from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, 
  TextField, Button, Stack, Grid, Typography, Divider,
  InputAdornment, Box, Paper, IconButton
} from '@mui/material';
import { CreateRecordData, MedicalRecord, UpdateRecordData, MedicalVitals } from '../logic/useAdminMedicalRecords';
import ICDAutocomplete from './ICDAutocomplete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloseIcon from '@mui/icons-material/Close';

export default function RecordForm({
  open,
  onClose,
  onSubmit,
  record
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateRecordData | UpdateRecordData) => Promise<void>;
  record: MedicalRecord | null;
}) {
  const [form, setForm] = useState<CreateRecordData>({
    visit_date: new Date().toISOString().split('T')[0],
    chief_complaint: '',
    subjective: '',
    objective: '',
    assessment: '',
    plan_diagnostics: '',
    plan_medications: '',
    plan_instructions: '',
    plan_notes: '',
    diagnosis: '',
    diagnosis_icd_codes: [],
    treatment_prescription: '',
    lab_requests: '',
    notes: '',
    vitals: {
      weight_kg: 0,
      height_cm: 0,
    },
    follow_up_date: '',
    attachments: [] as File[]
  });

  const [bpValue, setBpValue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (record) {
      setForm({
        visit_date: record.visit_date?.split('T')[0] || new Date().toISOString().split('T')[0],
        chief_complaint: record.chief_complaint || '',
        subjective: record.subjective || '',
        objective: record.objective || '',
        assessment: record.assessment || '',
        plan_diagnostics: record.plan_diagnostics || '',
        plan_medications: record.plan_medications || '',
        plan_instructions: record.plan_instructions || '',
        plan_notes: record.plan_notes || '',
        diagnosis: record.diagnosis || '',
        diagnosis_icd_codes: record.diagnosis_icd_codes || [],
        treatment_prescription: record.treatment_prescription || '',
        lab_requests: record.lab_requests || '',
        notes: record.notes || '',
        follow_up_date: record.follow_up_date?.split('T')[0] || ''
      });
      // Vitals handled separately if linkage is made later
    } else {
      setForm(prev => ({
        ...prev,
        visit_date: new Date().toISOString().split('T')[0],
        chief_complaint: '',
        subjective: '',
        objective: '',
        assessment: '',
        plan_diagnostics: '',
        plan_medications: '',
        plan_instructions: '',
        plan_notes: '',
        diagnosis_icd_codes: [],
        vitals: { weight_kg: 0, height_cm: 0 },
        follow_up_date: ''
      }));
    }
  }, [record]);

  const bmiValue = useMemo(() => {
    const w = form.vitals?.weight_kg;
    const h = form.vitals?.height_cm;
    if (w && h && h > 0) {
      const heightInMeters = h / 100;
      return (w / (heightInMeters * heightInMeters)).toFixed(2);
    }
    return '0.00';
  }, [form.vitals?.weight_kg, form.vitals?.height_cm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Split BP if provided
      const finalVitals = { ...form.vitals };
      if (bpValue && bpValue.includes('/')) {
        const [sys, dia] = bpValue.split('/').map(s => parseInt(s.trim()));
        if (!isNaN(sys)) finalVitals.systolic_bp = sys;
        if (!isNaN(dia)) finalVitals.diastolic_bp = dia;
      }

      await onSubmit({ ...form, vitals: finalVitals });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setForm(prev => ({ ...prev, attachments: [...(prev.attachments || []), ...files] }));
    }
  };

  const removeFile = (index: number) => {
    setForm(prev => ({
      ...prev,
      attachments: prev.attachments?.filter((_, i) => i !== index)
    }));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '24px',
          background: 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
          maxHeight: '90vh'
        }
      }}
    >
      <DialogTitle sx={{ 
        fontWeight: 800, color: '#1e293b', 
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)', px: 3, py: 2 
      }}>
        {record ? 'Refine Consultation Record' : 'New Patient Encounter'}
      </DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={3.5}>
            
            {/* Section: Visit Info */}
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                 <TextField
                  label="Visit Date"
                  type="date"
                  value={form.visit_date}
                  onChange={(e) => setForm(prev => ({ ...prev, visit_date: e.target.value }))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Chief Complaint"
                  value={form.chief_complaint}
                  onChange={(e) => setForm(prev => ({ ...prev, chief_complaint: e.target.value }))}
                  required
                  fullWidth
                  placeholder="Primary reason for patient visit..."
                />
              </Grid>
            </Grid>

            {/* Section: Vitals (Directly below Chief Complaint) */}
            <Paper elevation={0} sx={{ p: 2, bgcolor: '#f1f5f9', borderRadius: '16px' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: '#475569' }}>
                PATIENT VITALS
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Wght (kg)"
                    type="number"
                    value={form.vitals?.weight_kg || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, weight_kg: parseFloat(e.target.value) } }))}
                    fullWidth size="small"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Hght (cm)"
                    type="number"
                    value={form.vitals?.height_cm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, height_cm: parseFloat(e.target.value) } }))}
                    fullWidth size="small"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="BMI"
                    value={bmiValue}
                    disabled
                    fullWidth size="small"
                    InputProps={{ readOnly: true }}
                    variant="filled"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="BP (sys/dia)"
                    value={bpValue}
                    onChange={(e) => setBpValue(e.target.value)}
                    placeholder="120/80"
                    fullWidth size="small"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Temp (°C)"
                    type="number"
                    value={form.vitals?.temperature_c || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, temperature_c: parseFloat(e.target.value) } }))}
                    fullWidth size="small"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="HR (bpm)"
                    type="number"
                    value={form.vitals?.heart_rate_bpm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, heart_rate_bpm: parseInt(e.target.value) } }))}
                    fullWidth size="small"
                  />
                </Grid>
              </Grid>
            </Paper>

            <Divider />

            {/* Section: SOAP */}
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: 1 }}>
              SOAP Analysis
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  label="S: Subjective"
                  multiline rows={3}
                  value={form.subjective}
                  onChange={(e) => setForm(prev => ({ ...prev, subjective: e.target.value }))}
                  fullWidth
                  placeholder="History, symptoms reported by patient..."
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="O: Objective"
                  multiline rows={3}
                  value={form.objective}
                  onChange={(e) => setForm(prev => ({ ...prev, objective: e.target.value }))}
                  fullWidth
                  placeholder="Physical findings, observations..."
                />
              </Grid>

              {/* Assessment Group */}
              <Grid item xs={12}>
                <Box sx={{ border: '1px solid #e2e8f0', p: 2, borderRadius: '16px', bgcolor: '#f8fafc' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#334155' }}>
                    A: ASSESSMENT & DIAGNOSIS
                  </Typography>
                  <Stack spacing={2.5}>
                    <ICDAutocomplete 
                      value={form.diagnosis_icd_codes || []}
                      onChange={(codes) => setForm(prev => ({ ...prev, diagnosis_icd_codes: codes }))}
                    />
                    <TextField
                      label="Assessment Notes"
                      multiline rows={3}
                      value={form.assessment}
                      onChange={(e) => setForm(prev => ({ ...prev, assessment: e.target.value }))}
                      fullWidth
                      placeholder="Clinical judgment, Reasoning, and Impression..."
                      sx={{ bgcolor: '#ffffff', borderRadius: '12px' }}
                    />
                  </Stack>
                </Box>
              </Grid>
            </Grid>

            <Divider />

            {/* Section: Plan */}
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#10b981' }}>
              PLAN / TREATMENT
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                 <TextField
                  label="Medications / Rx"
                  multiline rows={3}
                  value={form.plan_medications || form.treatment_prescription}
                  onChange={(e) => setForm(prev => ({ ...prev, plan_medications: e.target.value, treatment_prescription: e.target.value }))}
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} md={6}>
                 <TextField
                  label="Diagnostics / Lab Requests"
                  multiline rows={3}
                  value={form.plan_diagnostics || form.lab_requests}
                  onChange={(e) => setForm(prev => ({ ...prev, plan_diagnostics: e.target.value, lab_requests: e.target.value }))}
                  fullWidth
                />
              </Grid>
              <Grid item xs={12}>
                 <TextField
                  label="Instructions / Notes"
                  multiline rows={2}
                  value={form.plan_instructions || form.notes}
                  onChange={(e) => setForm(prev => ({ ...prev, plan_instructions: e.target.value, notes: e.target.value }))}
                  fullWidth
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Follow-up Date"
                  type="date"
                  value={form.follow_up_date}
                  onChange={(e) => setForm(prev => ({ ...prev, follow_up_date: e.target.value }))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  helperText="Auto-creates an appointment for this day"
                />
              </Grid>
            </Grid>

            {/* Section: Attachments */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                ATTACHMENTS (PDF, Images, Lab results)
              </Typography>
              <input
                accept="image/*,application/pdf"
                id="attachment-upload"
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <label htmlFor="attachment-upload">
                <Button
                  component="span"
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                  sx={{ borderRadius: '12px', textTransform: 'none' }}
                >
                  Upload Documents
                </Button>
              </label>

              {form.attachments && form.attachments.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
                   {form.attachments.map((file, idx) => (
                     <Chip
                       key={idx}
                       label={file.name}
                       onDelete={() => removeFile(idx)}
                       sx={{ bgcolor: '#eff6ff' }}
                     />
                   ))}
                </Stack>
              )}
            </Box>

          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: '1px solid rgba(226, 232, 240, 0.8)' }}>
          <Button onClick={onClose} sx={{ textTransform: 'none', color: '#64748b' }}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              borderRadius: '12px',
              bgcolor: '#3b82f6',
              px: 4,
              textTransform: 'none',
              fontWeight: 700
            }}
          >
            {loading ? 'Processing...' : (record ? 'Update Consultation' : 'Save Consultation')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// Sub-component for Multiple Attachments Chip
const Chip = ({ label, onDelete, sx }: any) => (
  <Paper sx={{ 
    display: 'flex', alignItems: 'center', gap: 1, 
    px: 1.5, py: 0.5, borderRadius: '8px', 
    border: '1px solid #dbeafe', ...sx 
  }}>
    <Typography variant="caption" sx={{ fontWeight: 500 }}>{label}</Typography>
    <IconButton size="small" onClick={onDelete} sx={{ p: 0.2 }}>
      <CloseIcon fontSize="inherit" />
    </IconButton>
  </Paper>
);




