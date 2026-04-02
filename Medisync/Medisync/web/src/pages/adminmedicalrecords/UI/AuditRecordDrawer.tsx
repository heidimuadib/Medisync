import React from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Divider,
  Stack,
  Chip,
  Grid,
  Paper,
  Button,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PersonIcon from '@mui/icons-material/Person';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import VitalsIcon from '@mui/icons-material/SettingsInputAntenna';
import DescriptionIcon from '@mui/icons-material/Description';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ShieldIcon from '@mui/icons-material/Shield';
import { format } from 'date-fns';
import { MedicalRecord } from '../logic/useAdminMedicalRecords';

type AuditRecordDrawerProps = {
  open: boolean;
  onClose: () => void;
  record: MedicalRecord | null;
};

export default function AuditRecordDrawer({ open, onClose, record }: AuditRecordDrawerProps) {
  if (!record) return null;

  const hasSoap = record.subjective || record.objective || record.assessment;
  const hasPlan = record.plan_diagnostics || record.plan_medications || record.plan_instructions || record.plan_notes;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { 
          width: { xs: '100%', sm: 600 },
          bgcolor: '#f8fafc',
          borderLeft: '1px solid #e2e8f0',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.1)'
        }
      }}
    >
      <Box sx={{ p: 4, height: '100%', overflowY: 'auto' }}>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 4 }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <ShieldIcon sx={{ color: '#10b981', fontSize: 18 }} />
              <Typography variant="overline" sx={{ fontWeight: 800, color: '#10b981', letterSpacing: '0.1em' }}>
                SUPERADMIN AUDIT MODE (READ-ONLY)
              </Typography>
            </Stack>
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Record Detail
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
               Viewing permanent medical record activity metadata.
            </Typography>
          </Box>
          <IconButton 
            onClick={onClose} 
            sx={{ bgcolor: 'white', border: '1px solid #e2e8f0', '&:hover': { bgcolor: '#f1f5f9' } }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Divider sx={{ mb: 4 }} />

        {/* Section: Patient Summary */}
        <AuditSectionHeader icon={<PersonIcon sx={{ color: '#3b82f6' }} />} title="Patient & Medical Metadata" />
        <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <LabelValue label="PATIENT NAME" value={`${record.patient_first_name} ${record.patient_last_name}`} bold />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="CONSULTING DOCTOR" value={`Dr. ${record.doctor_first_name} ${record.doctor_last_name}`} bold />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="VISIT DATE" value={format(new Date(record.visit_date), 'MMM d, yyyy')} icon={<CalendarMonthIcon fontSize="small" sx={{ color: '#94a3b8' }} />} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="RECORD ID" value={`#${record.record_id.slice(0, 8)}`} />
            </Grid>
            <Grid item xs={12}>
               <Stack direction="row" spacing={1}>
                 <Chip label={record.chief_complaint || 'General Consultation'} size="small" sx={{ fontWeight: 700, bgcolor: '#eff6ff', color: '#1d4ed8' }} />
                 <Chip label="Read-Only View" size="small" variant="outlined" sx={{ fontWeight: 600, bgcolor: '#f8fafc' }} />
               </Stack>
            </Grid>
          </Grid>
        </Paper>

        {/* Section: SOAP Assessment (Role-Restricted View) */}
        {hasSoap && (
          <>
            <AuditSectionHeader icon={<DescriptionIcon sx={{ color: '#8b5cf6' }} />} title="Clinical Analysis (SOAP)" />
            <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
              <Stack spacing={3}>
                {record.subjective && <LabelValue label="SUBJECTIVE" value={record.subjective} multiline />}
                {record.objective && <LabelValue label="OBJECTIVE" value={record.objective} multiline />}
                {record.assessment && <LabelValue label="ASSESSMENT" value={record.assessment} multiline bold />}
              </Stack>
            </Paper>
          </>
        )}

        {/* Section: Diagnosis */}
        {(record.diagnosis || (record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0)) && (
          <>
            <AuditSectionHeader icon={<MedicalServicesIcon sx={{ color: '#ef4444' }} />} title="Assessment & Diagnosis" />
            <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
              <Stack spacing={2}>
                {record.diagnosis && <LabelValue label="FINAL DIAGNOSIS" value={record.diagnosis} bold />}
                {record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0 && (
                   <Box>
                     <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, mb: 1, display: 'block' }}>ICD-10 CODES</Typography>
                     <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                        {record.diagnosis_icd_codes.map((code, i) => (
                          <Chip key={i} label={code} size="small" sx={{ fontWeight: 700, bgcolor: '#f1f5f9' }} />
                        ))}
                     </Stack>
                   </Box>
                )}
              </Stack>
            </Paper>
          </>
        )}

        {/* Section: Audit Trail Metadata */}
        <AuditSectionHeader icon={<HistoryToggleOffIcon sx={{ color: '#94a3b8' }} />} title="Audit Activity Metadata" />
        <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>CREATED AT</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#1e293b' }}>{format(new Date(record.created_at), 'MMM d, yyyy • h:mm a')}</Typography>
            </Stack>
            <Divider />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>LAST UPDATED</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#1e293b' }}>{format(new Date(record.updated_at), 'MMM d, yyyy • h:mm a')}</Typography>
            </Stack>
          </Stack>
        </Paper>

        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
           <Button 
            fullWidth 
            variant="outlined" 
            onClick={onClose}
            sx={{ borderRadius: '12px', py: 1.5, fontWeight: 700, borderColor: '#e2e8f0', color: '#64748b' }}
           >
             Close View
           </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

function AuditSectionHeader({ icon, title }: { icon: React.ReactNode, title: string }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
      {icon}
      <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem' }}>
        {title}
      </Typography>
    </Stack>
  );
}

function LabelValue({ label, value, bold = false, multiline = false, icon }: { label: string, value: string, bold?: boolean, multiline?: boolean, icon?: React.ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <Stack direction="row" spacing={1} alignItems="flex-start">
        {icon}
        <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: bold ? 700 : 500, lineHeight: 1.6, whiteSpace: multiline ? 'pre-line' : 'normal' }}>
          {value || 'Not provided'}
        </Typography>
      </Stack>
    </Box>
  );
}
