import React, { useMemo, useState, useCallback } from 'react';
import { Box, Typography, TextField, Stack, Divider, IconButton, Dialog, DialogContent, Button } from '@mui/material';
import { 
  HistoryEduOutlined, 
  MonitorHeartOutlined, 
  EditNoteOutlined, 
  MedicationOutlined, 
  ScienceOutlined, 
  CalendarMonthOutlined,
  LocalPrintshopOutlined,
  CloudUploadOutlined,
  PhotoCameraOutlined
} from '@mui/icons-material';
import { type ConsultationState, type PatientRecord } from '../brain/recordsTypes';
import { ICD11Autocomplete } from './ICD11Autocomplete';
import { ClinicCalendar } from './ClinicCalendar';

// Plain white surfaces (spec §3).
const panelSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
  padding: 3,
  position: 'relative',
  overflow: 'hidden',
} as const;

const inputSx = {
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#ffffff',
    borderRadius: '6px',
    transition: 'border-color 0.15s ease',
    '& fieldset': { borderColor: '#e2e8f0' },
    '&:hover fieldset': { borderColor: 'primary.main' },
    '&.Mui-focused fieldset': { borderWidth: '2px' },
  },
  '& .MuiInputLabel-root': { fontFamily: 'Outfit, sans-serif', fontWeight: 600 },
} as const;

interface Props {
  form: ConsultationState;
  updateForm: (field: keyof ConsultationState, value: string | string[] | import('../brain/recordsTypes').ICDCode[] | null) => void;
  isDark: boolean;
  patient: PatientRecord;
  attachedFiles: File[];
  onAttachFiles: (files: FileList | null) => void;
}

// Extracted outside ConsultationSheet to avoid "component created during render" errors.
// React would reset SectionHeader's internal state on every parent re-render if defined inline.
const SectionHeader = ({ icon, title, onPrint }: { icon: React.ReactNode, title: string, onPrint?: () => void }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      mb: 2,
      mt: 1,
      userSelect: 'none',
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{
        p: 1.25,
        borderRadius: '6px',
        bgcolor: '#f8fafc',
        border: '1px solid #e2e8f0',
        color: 'primary.main',
        display: 'flex',
      }}>
        {icon}
      </Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 800, fontFamily: 'Outfit, sans-serif', letterSpacing: -0.5, fontSize: '1.1rem' }}>
        {title}
      </Typography>
    </Box>
    {onPrint && (
      <IconButton size="small" onClick={(e) => { e.stopPropagation(); onPrint(); }} sx={{
        color: 'primary.main',
        bgcolor: '#f8fafc',
        border: '1px solid #e2e8f0',
        '&:hover': { bgcolor: 'primary.main', color: '#fff' }
      }}>
        <LocalPrintshopOutlined fontSize="small" />
      </IconButton>
    )}
  </Box>
);

export const ConsultationSheet: React.FC<Props> = React.memo(({ form, updateForm, isDark, patient, attachedFiles, onAttachFiles }) => {
  const [printMode, setPrintMode] = useState<'RX' | 'LAB' | null>(null);
  


  const BMIInterpretation = useMemo(() => {
    const w = parseFloat(form.weight);
    const h = parseFloat(form.height) / 100;
    if (w > 0 && h > 0) {
      const val = w / (h * h);
      if (val < 18.5) return { text: 'Underweight' };
      if (val < 25) return { text: 'Normal' };
      if (val < 30) return { text: 'Overweight' };
      return { text: 'Obese' };
    }
    return null;
  }, [form.weight, form.height]);

  const bmiValue = useMemo(() => {
    const w = parseFloat(form.weight);
    const h = parseFloat(form.height) / 100;
    return (w > 0 && h > 0) ? (w / (h * h)).toFixed(1) : '--';
  }, [form.weight, form.height]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // Memoize vitals config to avoid re-creating on every keystroke.
  // Values only — no per-vital colours.
  const vitalsConfig = useMemo(() => [
    { label: 'BP (Sys/Dia)', value: [form.sys, form.dia] },
    { label: 'HR (bpm)', value: form.hr },
    { label: 'RR (b/min)', value: form.rr },
    { label: 'Temp (°C)', value: form.temp },
    { label: 'SpO2 (%)', value: form.spo2 }
  ], [form.sys, form.dia, form.hr, form.rr, form.temp, form.spo2]);

  return (
    <Box sx={{ ...panelSx, p: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
      
      {/* Current Thread Header (if resuming) */}
      {form.caseId && (
        <Box sx={{ p: 2, borderRadius: '6px', bgcolor: 'primary.main', color: '#fff', mb: -2, display: 'flex', alignItems: 'center', gap: 1 }}>
           <HistoryEduOutlined fontSize="small" />
           <Typography variant="body2" sx={{ fontWeight: 800 }}>
             CONTINUING MEDICAL THREAD: {form.caseTitle || 'Existing Case'}
           </Typography>
        </Box>
      )}

      {/* 1. VISIT INFO */}
      <Box>
        <SectionHeader icon={<HistoryEduOutlined />} title="Visit Information" />
        <Box sx={{ mt: 1 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 3 }}>
          <ClinicCalendar 
            label="Visit Date"
            value={form.visitDate} 
            onChange={(val) => updateForm('visitDate', val)}
            isDark={isDark}
          />
          <TextField 
            fullWidth label="Visit Time" 
            type="time"
            value={form.visitTime} 
            onChange={(e) => updateForm('visitTime', e.target.value)} 
            sx={inputSx} 
          />
        </Box>
        <Box sx={{ mt: 3 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', mb: 1, display: 'block' }}>CHIEF COMPLAINT *</Typography>
          <TextField 
            fullWidth multiline rows={2} 
            placeholder="What is the main reason for visit?" 
            value={form.chiefComplaint} 
            onChange={(e) => updateForm('chiefComplaint', e.target.value)} 
            sx={inputSx} 
          />
        </Box>

        </Box>
      </Box>

      <Divider />

      {/* 2. VITALS & MEASUREMENTS */}
      <Box>
        <SectionHeader icon={<MonitorHeartOutlined />} title="Vitals & Measurements" />
        <Box sx={{ mt: 1 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, mb: 1, display: 'block' }}>Weight (kg)</Typography>
            <TextField fullWidth size="small" value={form.weight} onChange={(e) => updateForm('weight', e.target.value)} sx={inputSx} slotProps={{ input: { readOnly: true } }} />
          </Box>
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, mb: 1, display: 'block' }}>Height (cm)</Typography>
            <TextField fullWidth size="small" value={form.height} onChange={(e) => updateForm('height', e.target.value)} sx={inputSx} slotProps={{ input: { readOnly: true } }} />
          </Box>
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 800, mb: 1, display: 'block' }}>BMI</Typography>
            <Box sx={{
              height: 40,
              display: 'flex',
              alignItems: 'center',
              px: 2,
              borderRadius: '6px',
              bgcolor: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: 'text.primary',
              fontWeight: 800
            }}>
              {bmiValue} {BMIInterpretation && `(${BMIInterpretation.text})`}
            </Box>
          </Box>
          <Box /> {/* Spacer */}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' }, gap: 2.5 }}>
          {vitalsConfig.map((v, i) => (
            <Box key={i} sx={{
              p: 2,
              borderRadius: '6px',
              bgcolor: '#ffffff',
              border: '1px solid #e2e8f0',
              transition: 'border-color 0.15s ease',
              '&:hover': { borderColor: '#3b82f6' }
            }}>
              <Typography variant="caption" sx={{ fontWeight: 800, mb: 1.5, display: 'block', color: 'text.secondary' }}>{v.label}</Typography>
              {Array.isArray(v.value) ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                   <Typography variant="h6" sx={{ fontWeight: 900 }}>{v.value[0] || '--'}</Typography>
                   <Typography sx={{ opacity: 0.3, fontWeight: 900 }}>/</Typography>
                   <Typography variant="h6" sx={{ fontWeight: 900 }}>{v.value[1] || '--'}</Typography>
                </Box>
              ) : (
                <Typography variant="h6" sx={{ fontWeight: 900 }}>{v.value || '--'}</Typography>
              )}
            </Box>
          ))}
        </Box>

        </Box>
      </Box>

      <Divider />

      {/* 3. CLINICAL (SOAP) */}
      <Box>
        <SectionHeader icon={<EditNoteOutlined />} title="Clinical (SOAP)" />
        <Box sx={{ mt: 1 }}>
        <Stack spacing={3}>
           <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', mb: 1, display: 'block' }}>S: SUBJECTIVE</Typography>
              <TextField fullWidth multiline rows={3} placeholder="History, symptoms reported by patient..." value={form.subjective} onChange={(e) => updateForm('subjective', e.target.value)} sx={inputSx} />
           </Box>
           <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', mb: 1, display: 'block' }}>O: OBJECTIVE</Typography>
              <TextField fullWidth multiline rows={3} placeholder="Physical examination findings, observations..." value={form.objective} onChange={(e) => updateForm('objective', e.target.value)} sx={inputSx} />
           </Box>
           
           <Box sx={{ p: 3, borderRadius: '6px', bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2, color: 'primary.main' }}>A: ASSESSMENT</Typography>
              <Box>
                <Box sx={{ fontWeight: 800, mb: 1, display: 'block', fontSize: '0.75rem', color: 'text.secondary', textTransform: 'uppercase' }}>DIAGNOSIS (ICD-11)</Box>
                <ICD11Autocomplete 
                  isDark={isDark}
                  selectedCodes={form.diagnosisICD}
                  onSelect={(code) => {
                    updateForm('diagnosisICD', [...form.diagnosisICD, code]);
                  }}
                  onRemove={(code) => {
                    updateForm('diagnosisICD', form.diagnosisICD.filter(c => c.code !== code));
                  }}
                />
              </Box>
              <Box sx={{ mt: 3 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, mb: 1, display: 'block' }}>ASSESSMENT NOTES</Typography>
                <TextField fullWidth multiline rows={3} placeholder="Clinical judgment, diagnostic summary, reasoning..." value={form.assessmentNotes} onChange={(e) => updateForm('assessmentNotes', e.target.value)} sx={inputSx} />
              </Box>
           </Box>
        </Stack>

        </Box>
      </Box>

      <Divider />

      {/* 4. PLAN & MANAGEMENT (Rx) */}
      <Box>
        <SectionHeader
          icon={<Box component="span" sx={{ fontSize: '1.5rem', fontWeight: 900, lineHeight: 1 }}>℞</Box>}
          title="Plan & Management"
        />
        
        <Box sx={{ mt: 1 }}>
          <Stack spacing={3}>
            <Box>
              <SectionHeader icon={<ScienceOutlined />} title="DIAGNOSTICS" onPrint={() => setPrintMode('LAB')} />
              <TextField fullWidth multiline rows={2} placeholder="Requested tests (CBC, X-Ray, etc.)" value={form.planDiagnostics} onChange={(e) => updateForm('planDiagnostics', e.target.value)} sx={inputSx} />
            </Box>
            <Box>
              <SectionHeader icon={<MedicationOutlined />} title="MEDICATION" onPrint={() => setPrintMode('RX')} />
              <TextField fullWidth multiline rows={3} placeholder="Prescribed drugs, dosage, frequency" value={form.planMedications} onChange={(e) => updateForm('planMedications', e.target.value)} sx={inputSx} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', mb: 1, display: 'block' }}>SPECIAL INSTRUCTIONS</Typography>
              <TextField fullWidth multiline rows={2} placeholder="Follow-up instructions, diet, exercise..." value={form.planInstructions} onChange={(e) => updateForm('planInstructions', e.target.value)} sx={inputSx} />
            </Box>
          </Stack>

        </Box>
      </Box>

      <Divider />

      {/* 5. LABORATORY & FOLLOW-UP */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 350px' }, gap: 4 }}>
        <Box>
          <SectionHeader icon={<ScienceOutlined />} title="Laboratory Results" />
          <Box sx={{
            p: 4,
            borderRadius: '6px',
            border: '2px dashed #e2e8f0',
            bgcolor: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
            minHeight: 150,
            transition: 'border-color 0.15s ease',
            '&:hover': {
              borderColor: 'primary.main',
            }
          }}>
            <Box sx={{ textAlign: 'center' }}>
               <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700, mb: 0.5 }}>
                 Digitize Clinical Documents
               </Typography>
               <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.7 }}>
                 Support for PDF, Image (JPG/PNG), or Direct Capture
               </Typography>
            </Box>

            <Stack direction="row" spacing={2}>
              <Button 
                variant="contained" 
                startIcon={<CloudUploadOutlined />}
                component="label"
                sx={{ borderRadius: '6px', fontWeight: 800, textTransform: 'none', px: 3 }}
              >
                Upload File
                <input 
                  hidden 
                  type="file" 
                  multiple 
                  accept="image/*,application/pdf" 
                  onChange={(e) => onAttachFiles(e.target.files)} 
                />
              </Button>
              <Button 
                variant="outlined" 
                startIcon={<PhotoCameraOutlined />}
                component="label"
                sx={{ borderRadius: '6px', fontWeight: 800, textTransform: 'none', px: 3 }}
              >
                Take Photo
                <input 
                  hidden 
                  type="file" 
                  accept="image/*" 
                  capture="environment" 
                  onChange={(e) => onAttachFiles(e.target.files)} 
                />
              </Button>
            </Stack>

            {/* Preview Area for attached files */}
            {attachedFiles.length > 0 && (
              <Box sx={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'center' }}>
                 {attachedFiles.map((file, idx) => (
                   <Box key={idx} sx={{
                     width: 80,
                     height: 80,
                     borderRadius: '6px',
                     bgcolor: '#f8fafc',
                     border: '1px solid #e2e8f0',
                     display: 'flex',
                     flexDirection: 'column',
                     alignItems: 'center',
                     justifyContent: 'center',
                     overflow: 'hidden',
                     position: 'relative',
                     p: 0.5
                   }}>
                      {file.type.startsWith('image/') ? (
                        <Box component="img" src={URL.createObjectURL(file)} sx={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 1 }} />
                      ) : (
                        <ScienceOutlined sx={{ fontSize: 24, opacity: 0.5 }} />
                      )}
                      <Typography variant="caption" sx={{ fontSize: '0.6rem', mt: 0.5, fontWeight: 800, textAlign: 'center', position: 'absolute', bottom: 0, width: '100%', bgcolor: 'rgba(0,0,0,0.5)', color: '#fff' }}>
                        {file.name.substring(0, 8)}...
                      </Typography>
                   </Box>
                 ))}
              </Box>
            )}
          </Box>
        </Box>

        <Box>
          <SectionHeader icon={<CalendarMonthOutlined />} title="Scheduled Follow-up" />
          <ClinicCalendar 
            variant="inline"
            value={form.followUpDate} 
            onChange={(val) => updateForm('followUpDate', val)}
            isDark={isDark}
          />
          {form.followUpDate && (
            <Box sx={{ mt: 2, p: 2, borderRadius: '6px', bgcolor: '#f8fafc', borderLeft: '4px solid #3b82f6' }}>
              <Box sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.75rem' }}>
                System will auto-schedule clinical follow-up for {new Date(form.followUpDate).toLocaleDateString()}.
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* PRINT PREVIEW MODAL */}
      <Dialog 
        open={!!printMode} 
        onClose={() => setPrintMode(null)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: 0,
              backgroundImage: 'none',
              bgcolor: '#fff',
              color: '#000',
              "@media print": {
                 boxShadow: 'none',
                 m: 0,
                 p: 0,
                 width: '100%'
              }
            }
          }
        }}
      >
        <DialogContent sx={{ p: 5, "@media print": { p: 2 } }}>
           {/* Header / Clinic Info — real brand only; no invented doctor
               name, licence numbers, or specialisation. */}
           <Box sx={{ textAlign: 'center', mb: 4, borderBottom: '2px solid #000', pb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 900, fontFamily: 'Outfit, sans-serif' }}>GSY PHARMA CLINICAL SUITE</Typography>
           </Box>

           {/* Patient Info Bar */}
           <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 2, mb: 4, p: 2, border: '1px solid #000' }}>
              <Box>
                 <Typography variant="caption" sx={{ fontWeight: 800, display: 'block' }}>PATIENT NAME:</Typography>
                 <Typography variant="body1" sx={{ fontWeight: 900 }}>{patient?.name || '---'}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                 <Typography variant="caption" sx={{ fontWeight: 800, display: 'block' }}>DATE:</Typography>
                 <Typography variant="body1" sx={{ fontWeight: 900 }}>{new Date().toLocaleDateString()}</Typography>
              </Box>
              <Box>
                 <Typography variant="caption" sx={{ fontWeight: 800, display: 'block' }}>AGE / GENDER:</Typography>
                 <Typography variant="body2">{patient?.age || '0'} / {patient?.gender || '---'}</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                 <Typography variant="caption" sx={{ fontWeight: 800, display: 'block' }}>REF ID:</Typography>
                 <Typography variant="body2">{patient?.id || '---'}</Typography>
              </Box>
           </Box>

           {/* Plan Content */}
           <Box sx={{ minHeight: 400 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                 {printMode === 'RX' && (
                   <Typography variant="h2" sx={{ fontWeight: 900, mr: 2 }}>℞</Typography>
                 )}
                 <Typography variant="h6" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>
                    {printMode === 'RX' ? 'Prescription' : 'Laboratory Request'}
                 </Typography>
              </Box>

              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', lineHeight: 1.8 }}>
                 {printMode === 'RX' ? form.planMedications : form.planDiagnostics}
              </Typography>
              
              {printMode === 'RX' && form.planInstructions && (
                 <Box sx={{ mt: 4, p: 2, border: '1px dashed #000' }}>
                    <Typography variant="caption" sx={{ fontWeight: 900, display: 'block' }}>SPECIAL INSTRUCTIONS:</Typography>
                    <Typography variant="body2">{form.planInstructions}</Typography>
                 </Box>
              )}
           </Box>

           {/* Signature — a blank line for the attending physician. */}
           <Box sx={{ mt: 8, textAlign: 'right' }}>
              <Box sx={{ width: 200, ml: 'auto', borderBottom: '1px solid #000', mb: 1 }} />
              <Typography variant="caption">Licensed Physician</Typography>
           </Box>

           {/* Footer Action (Hidden on Print) */}
           <Box sx={{ mt: 4, display: 'flex', gap: 2, "@media print": { display: 'none' } }}>
              <Button fullWidth variant="contained" onClick={handlePrint} startIcon={<LocalPrintshopOutlined />}>
                 Print Now
              </Button>
              <Button fullWidth variant="outlined" color="inherit" onClick={() => setPrintMode(null)}>
                 Cancel
              </Button>
           </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
});

ConsultationSheet.displayName = 'ConsultationSheet';
