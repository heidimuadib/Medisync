import React, { useEffect, useState, useMemo } from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, 
  TextField, Button, Stack, Grid, Typography, Divider,
  InputAdornment, Box, Paper, IconButton
} from '@mui/material';
import { CreateRecordData, MedicalRecord, UpdateRecordData, MedicalVitals } from '../logic/useAdminMedicalRecords';
import ICDAutocomplete from './ICDAutocomplete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import ScannerIcon from '@mui/icons-material/Scanner';
import PreviewIcon from '@mui/icons-material/Preview';
import CloseIcon from '@mui/icons-material/Close';
import PrescriptionModal from './PrescriptionModal';
import { useAuth } from '../../../context/AuthContext';

export default function RecordForm({
  open,
  onClose,
  onSubmit,
  record,
  patientName,
  patientDob,
  pastRecords = []
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateRecordData | UpdateRecordData) => Promise<void>;
  record: MedicalRecord | null;
  patientName?: string;
  patientDob?: string;
  pastRecords?: MedicalRecord[];
}) {
  const { user } = useAuth();
  const [form, setForm] = useState<CreateRecordData>({
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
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
  const [isMobile, setIsMobile] = useState(false);
  const [previews, setPreviews] = useState<{name: string, url: string, type: string}[]>([]);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [resumingRecord, setResumingRecord] = useState<MedicalRecord | null>(null);

  const calculateAge = (dob?: string) => {
    if (!dob) return undefined;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(window.innerWidth < 900);
    };
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  useEffect(() => {
    if (form.attachments && form.attachments.length > 0) {
      const newPreviews = form.attachments.map(file => {
        if (file.type.startsWith('image/')) {
          return { name: file.name, url: URL.createObjectURL(file), type: file.type };
        }
        return { name: file.name, url: '', type: file.type };
      });
      setPreviews(newPreviews);
      
      return () => {
        newPreviews.forEach(p => {
          if (p.url) URL.revokeObjectURL(p.url);
        });
      };
    } else {
      setPreviews([]);
    }
  }, [form.attachments]);

  const handleScanPlaceholder = () => {
    alert("Scanner integration coming soon. Please upload the file instead.");
  };

  useEffect(() => {
    if (record) {
      setResumingRecord(null);
      setForm({
        visit_date: record.visit_date?.split('T')[0] || new Date().toISOString().split('T')[0],
        visit_time: record.visit_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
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
    } else {
      // Persistence: Check pastRecords for today's record by current doctor
      const today = new Date().toISOString().split('T')[0];
      const todayRec = pastRecords?.find((r: MedicalRecord) => 
        r.visit_date?.split('T')[0] === today && 
        String(r.doctor_id) === String(user?.id)
      );

      if (todayRec) {
        setResumingRecord(todayRec);
        setForm({
          visit_date: todayRec.visit_date?.split('T')[0] || today,
          visit_time: todayRec.visit_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
          chief_complaint: todayRec.chief_complaint || '',
          subjective: todayRec.subjective || '',
          objective: todayRec.objective || '',
          assessment: todayRec.assessment || '',
          plan_diagnostics: todayRec.plan_diagnostics || '',
          plan_medications: todayRec.plan_medications || '',
          plan_instructions: todayRec.plan_instructions || '',
          plan_notes: todayRec.plan_notes || '',
          diagnosis: todayRec.diagnosis || '',
          diagnosis_icd_codes: todayRec.diagnosis_icd_codes || [],
          treatment_prescription: todayRec.treatment_prescription || '',
          lab_requests: todayRec.lab_requests || '',
          notes: todayRec.notes || '',
          follow_up_date: todayRec.follow_up_date?.split('T')[0] || ''
        });
      } else {
        setResumingRecord(null);
        setForm({
          visit_date: new Date().toISOString().split('T')[0],
          visit_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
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
        });
      }
    }
  }, [record, pastRecords, user?.id]);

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

      await onSubmit({ ...form, vitals: finalVitals, record_id: resumingRecord?.record_id });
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
            
            {/* Historical Records Section */}
            {pastRecords && pastRecords.length > 0 && (
              <Box sx={{ mb: 1 }}>
                <Button 
                  fullWidth 
                  onClick={() => setShowHistory(!showHistory)}
                  startIcon={<PreviewIcon />}
                  sx={{ 
                    justifyContent: 'space-between', 
                    bgcolor: '#f8fafc', 
                    color: '#475569',
                    borderRadius: '12px',
                    py: 1.5, px: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    '&:hover': { bgcolor: '#f1f5f9' }
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Previous Records ({pastRecords.length})
                  </Typography>
                  {showHistory ? <CloseIcon /> : <CloudUploadIcon sx={{ transform: 'rotate(180deg)' }} />}
                </Button>

                {showHistory && (
                  <Stack spacing={1.5} sx={{ mt: 2, maxHeight: '300px', overflowY: 'auto', p: 1 }}>
                    {pastRecords.map((rec: MedicalRecord, idx: number) => (
                      <Paper key={rec.record_id} elevation={0} sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1e293b' }}>
                              {rec.visit_date ? new Date(rec.visit_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                              {rec.visit_time && ` @ ${rec.visit_time}`}
                            </Typography>
                            {idx === 0 && (
                              <Box sx={{ bgcolor: '#3b82f6', px: 1, py: 0.2, borderRadius: '4px' }}>
                                <Typography variant="caption" sx={{ color: '#fff', fontWeight: 900, fontSize: '0.65rem' }}>LAST VISIT</Typography>
                              </Box>
                            )}
                          </Stack>
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Dr. {rec.doctor_last_name}
                          </Typography>
                        </Box>
                        <Divider sx={{ my: 1, opacity: 0.5 }} />
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 0.5 }}>COMPLAINT:</Typography>
                        <Typography variant="body2" sx={{ color: '#334155', mb: 1 }}>{rec.chief_complaint}</Typography>
                        
                        {(rec.assessment || rec.diagnosis) && (
                          <>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'block', mb: 0.5 }}>DIAGNOSIS:</Typography>
                            <Typography variant="body2" sx={{ color: '#334155' }}>{rec.diagnosis || rec.assessment}</Typography>
                          </>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                )}
                <Divider sx={{ mt: 3 }} />
              </Box>
            )}

            {resumingRecord && (
              <Box sx={{ bgcolor: '#ecfdf5', p: 1.5, borderRadius: '12px', border: '1px solid #10b981', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <CloudUploadIcon sx={{ color: '#10b981' }} />
                <Typography variant="body2" sx={{ color: '#065f46', fontWeight: 700 }}>
                  Resuming your consultation session from today. Changes will update the existing record.
                </Typography>
              </Box>
            )}

            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: 1 }}>
              {resumingRecord || record ? 'Modify Consultation' : 'New Consultation'}
            </Typography>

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
              <Grid item xs={12} md={6}>
                 <TextField
                  label="Visit Time"
                  value={form.visit_time || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, visit_time: e.target.value }))}
                  fullWidth
                  placeholder="HH:MM AM/PM"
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
                    InputProps={{ readOnly: user?.role === 'DOCTOR' }}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Hght (cm)"
                    type="number"
                    value={form.vitals?.height_cm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, height_cm: parseFloat(e.target.value) } }))}
                    fullWidth size="small"
                    InputProps={{ readOnly: user?.role === 'DOCTOR' }}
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
                    InputProps={{ readOnly: user?.role === 'DOCTOR' }}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="Temp (°C)"
                    type="number"
                    value={form.vitals?.temperature_c || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, temperature_c: parseFloat(e.target.value) } }))}
                    fullWidth size="small"
                    InputProps={{ readOnly: user?.role === 'DOCTOR' }}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <TextField
                    label="HR (bpm)"
                    type="number"
                    value={form.vitals?.heart_rate_bpm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vitals: { ...prev.vitals, heart_rate_bpm: parseInt(e.target.value) } }))}
                    fullWidth size="small"
                    InputProps={{ readOnly: user?.role === 'DOCTOR' }}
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

            {/* Section: Plan & Management */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h4" sx={{ fontWeight: 500, fontFamily: 'serif', color: '#0f172a' }}>℞</Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#10b981' }}>Plan & Management</Typography>
                </Stack>
                <Button 
                  variant="outlined" 
                  size="small" 
                  startIcon={<PreviewIcon />}
                  onClick={() => setIsPreviewModalOpen(true)}
                  sx={{ borderRadius: '8px', textTransform: 'none' }}
                >
                  Preview & Print (A5)
                </Button>
              </Stack>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" sx={{ fontWeight: 900, color: '#334155', display: 'block', mb: 0.5, letterSpacing: 1 }}>
                      DIAGNOSTICS
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      placeholder="Laboratory requests, imaging, etc."
                      value={form.plan_diagnostics || form.lab_requests}
                      onChange={(e) => setForm(prev => ({ ...prev, plan_diagnostics: e.target.value, lab_requests: e.target.value }))}
                      sx={{ bgcolor: '#ffffff' }}
                    />
                  </Box>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" sx={{ fontWeight: 900, color: '#334155', display: 'block', mb: 0.5, letterSpacing: 1 }}>
                      MEDICATION
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      placeholder="Prescriptions, dosage, and frequency"
                      value={form.plan_medications || form.treatment_prescription}
                      onChange={(e) => setForm(prev => ({ ...prev, plan_medications: e.target.value, treatment_prescription: e.target.value }))}
                      sx={{ bgcolor: '#ffffff' }}
                    />
                  </Box>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Instructions / Notes"
                    multiline
                    rows={2}
                    placeholder="Patient instructions, diet, follow-up notes..."
                    value={form.plan_instructions || form.notes}
                    onChange={(e) => setForm(prev => ({ ...prev, plan_instructions: e.target.value, notes: e.target.value }))}
                  />
                </Grid>
              </Grid>
            </Box>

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

            {/* Section: Prescription Preview & Printing */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, color: '#475569', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                Prescription & Lab Printing
              </Typography>
              <Button 
                variant="outlined" 
                fullWidth 
                startIcon={<PreviewIcon />}
                onClick={() => setIsPreviewModalOpen(true)}
                sx={{ 
                  py: 1.5, 
                  borderRadius: '12px', 
                  textTransform: 'none', 
                  fontWeight: 700,
                  borderWidth: '2px',
                  '&:hover': { borderWidth: '2px' }
                }}
              >
                Preview Prescription (A5)
              </Button>
            </Box>

            {/* Section: Laboratory Results */}
            <Box>
               <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, color: '#475569', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                Laboratory Results
              </Typography>
              
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ScannerIcon />}
                  onClick={handleScanPlaceholder}
                  sx={{ 
                    borderRadius: '8px', 
                    textTransform: 'none',
                    borderColor: '#cbd5e1',
                    color: '#64748b',
                    py: 0.5
                  }}
                >
                  Scan
                </Button>

                {isMobile && (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<PhotoCameraIcon />}
                    component="label"
                    sx={{ borderRadius: '8px', textTransform: 'none', py: 0.5 }}
                  >
                    Capture
                    <input
                      accept="image/*"
                      type="file"
                      capture="environment"
                      hidden
                      onChange={handleFileChange}
                    />
                  </Button>
                )}

                <Button
                  variant="outlined"
                  size="small"
                  component="label"
                  startIcon={<CloudUploadIcon />}
                  sx={{ 
                    borderRadius: '8px', 
                    textTransform: 'none', 
                    py: 0.5
                  }}
                >
                  Upload File
                  <input
                    accept="image/*,application/pdf"
                    type="file"
                    multiple
                    hidden
                    onChange={handleFileChange}
                  />
                </Button>
              </Stack>

              {previews.length > 0 && (
                <Box sx={{ mt: 2, p: 2, bgcolor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8', mb: 1.5, display: 'block', textTransform: 'uppercase' }}>
                    Uploaded Results ({previews.length}):
                  </Typography>
                  <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', pb: 1 }}>                    {previews.map((preview, idx) => (
                      <Box key={idx} sx={{ position: 'relative', minWidth: 80, maxWidth: 80 }}>
                        <Box 
                          onClick={() => preview.url ? setSelectedPreviewUrl(preview.url) : null}
                          sx={{ 
                            width: 80, height: 80, borderRadius: '8px', overflow: 'hidden', 
                            border: '1px solid #cbd5e1', bgcolor: '#ffffff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: preview.url ? 'pointer' : 'default',
                            transition: 'transform 0.2s',
                            '&:hover': { transform: preview.url ? 'scale(1.05)' : 'none' }
                          }}
                        >
                          {preview.url ? (
                            <img src={preview.url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Stack alignItems="center">
                              <CloudUploadIcon sx={{ color: '#94a3b8' }} />
                              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>PDF</Typography>
                            </Stack>
                          )}
                        </Box>
                        <Typography variant="caption" noWrap sx={{ display: 'block', mt: 0.5, fontSize: '0.65rem', textAlign: 'center', color: '#64748b' }}>
                          {preview.name}
                        </Typography>
                        <IconButton 
                          size="small" 
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(idx);
                          }}
                          sx={{ 
                            position: 'absolute', top: -8, right: -8, 
                            bgcolor: '#ffffff', boxShadow: 1,
                            '&:hover': { bgcolor: '#fee2e2' },
                            zIndex: 2
                          }}
                        >
                          <CloseIcon sx={{ fontSize: 14, color: '#ef4444' }} />
                        </IconButton>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </Box>

            {/* Image Viewer Dialog */}
            <Dialog 
              open={!!selectedPreviewUrl} 
              onClose={() => setSelectedPreviewUrl(null)}
              maxWidth="lg"
              fullWidth
              PaperProps={{
                sx: { bgcolor: 'rgba(0,0,0,0.9)', boxShadow: 'none', borderRadius: '16px', overflow: 'hidden' }
              }}
            >
              <Box sx={{ position: 'relative', p: 1, minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconButton 
                  onClick={() => setSelectedPreviewUrl(null)}
                  sx={{ position: 'absolute', top: 16, right: 16, color: '#ffffff', bgcolor: 'rgba(255,255,255,0.1)' }}
                >
                  <CloseIcon />
                </IconButton>
                {selectedPreviewUrl && (
                  <img src={selectedPreviewUrl} alt="expanded" style={{ maxWidth: '100%', maxHeight: '85vh', objectFit: 'contain' }} />
                )}
              </Box>
            </Dialog>
          </Stack>
        </DialogContent>
        <PrescriptionModal 
          open={isPreviewModalOpen}
          onClose={() => setIsPreviewModalOpen(false)}
          data={{
            patientName: patientName || (record ? `${record.doctor_first_name} ${record.doctor_last_name}` : undefined), 
            patientAge: calculateAge(patientDob),
            doctorName: record ? `DR. ${record.doctor_first_name} ${record.doctor_last_name}` : (user?.first_name ? `DR. ${user.first_name} ${user.last_name || ''}`.trim() : 'DR. JONAH CHRISTI MIÑOZA-ANCOG'),
            doctorSpecialization: user?.specialization || 'Diplomate , Family and Community Medicine',
            diagnostics: form.plan_diagnostics || form.lab_requests,
            medications: form.plan_medications || form.treatment_prescription,
            followUp: form.follow_up_date,
            date: form.visit_date,
            time: form.visit_time
          }}
        />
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




