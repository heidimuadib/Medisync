import React, { useState, useEffect } from 'react';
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
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { format } from 'date-fns';
import { MedicalRecord } from '../logic/useAdminMedicalRecords';

type AuditRecordDrawerProps = {
  open: boolean;
  onClose: () => void;
  record: MedicalRecord | null;
};

export default function AuditRecordDrawer({ open, onClose, record }: AuditRecordDrawerProps) {
  const [showSensitive, setShowSensitive] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowSensitive(false);
    }
  }, [open, record]);

  if (!record) return null;

  const hasSoap = record.subjective || record.objective || record.assessment || record.plan_diagnostics || record.plan_medications || record.plan_instructions || record.plan_notes;
  const hasDiagnosis = record.diagnosis || (record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0);
  const hasAttachments = record.attachment_urls && record.attachment_urls.length > 0;
  // Check if any vitals field is populated
  const hasVitals = record.systolic_bp || record.diastolic_bp || record.temperature_c || record.heart_rate_bpm || record.respiratory_rate_bpm || record.weight_kg || record.height_cm || record.oxygen_saturation_pct;
  
  const hasSensitiveData = hasSoap || hasDiagnosis || hasAttachments || record.follow_up_date || hasVitals || record.chief_complaint;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { 
          width: { xs: '100%', sm: 620 },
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
          </Grid>
        </Paper>

        {/* GATED SECTION: SENSITIVE CLINICAL DATA */}
        {hasSensitiveData && (
          <>
            {!showSensitive ? (
              <Paper 
                elevation={0} 
                sx={{ 
                  p: 6, 
                  mb: 4, 
                  borderRadius: '24px', 
                  border: '1px dashed #cbd5e1', 
                  bgcolor: 'rgba(241, 245, 249, 0.5)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2
                }}
              >
                <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
                  <LockIcon sx={{ color: '#94a3b8' }} />
                </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e293b' }}>
                    Clinical Content Gated
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                    Chief complaint, vitals, analysis, diagnosis, and treatment plans are hidden for privacy.
                  </Typography>
                </Box>
                <Button 
                  variant="contained" 
                  startIcon={<VisibilityIcon />}
                  onClick={() => setShowSensitive(true)}
                  sx={{ 
                    borderRadius: '12px', 
                    px: 4, 
                    py: 1, 
                    fontWeight: 700, 
                    bgcolor: '#1e293b',
                    '&:hover': { bgcolor: '#0f172a' }
                  }}
                >
                  Reveal Clinical Details
                </Button>
              </Paper>
            ) : (
              <Box sx={{ animation: 'fadeIn 0.4s ease' }}>
                <style>{`
                  @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                  }
                `}</style>
                
                {/* 1. Chief Complaint */}
                <AuditSectionHeader icon={<AssignmentIcon sx={{ color: '#3b82f6' }} />} title="Chief Complaint & Reason" />
                <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                   <Typography variant="body1" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.1rem' }}>
                      {record.chief_complaint || 'General Consultation'}
                   </Typography>
                </Paper>

                {/* 2. Vitals Section */}
                <AuditSectionHeader icon={<MonitorHeartIcon sx={{ color: '#ec4899' }} />} title="Clinical Vitals" />
                <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                   {hasVitals ? (
                     <Grid container spacing={3}>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="BLOOD PRESSURE" value={record.systolic_bp ? `${record.systolic_bp}/${record.diastolic_bp} mmHg` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="HEART RATE" value={record.heart_rate_bpm ? `${record.heart_rate_bpm} bpm` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="TEMPERATURE" value={record.temperature_c ? `${record.temperature_c} °C` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="RESPIRATORY" value={record.respiratory_rate_bpm ? `${record.respiratory_rate_bpm} breath/min` : 'Not taken'} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="SPO2" value={record.oxygen_saturation_pct ? `${record.oxygen_saturation_pct}%` : 'Not taken'} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="WEIGHT/HEIGHT" value={record.weight_kg ? `${record.weight_kg}kg / ${record.height_cm}cm` : 'Not recorded'} />
                        </Grid>
                        {record.vitals_notes && (
                          <Grid item xs={12}>
                             <LabelValue label="VITALS NOTES" value={record.vitals_notes} multiline />
                          </Grid>
                        )}
                     </Grid>
                   ) : (
                     <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', py: 2 }}>
                        No vitals data recorded for this visit.
                     </Typography>
                   )}
                </Paper>

                {/* 3. SOAP Assessment (S-O-A-P Content) */}
                {hasSoap && (
                  <>
                    <AuditSectionHeader icon={<DescriptionIcon sx={{ color: '#8b5cf6' }} />} title="Clinical Analysis (SOAP)" />
                    <Paper elevation={0} sx={{ p: 4, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                      <Stack spacing={4}>
                        {record.subjective && <LabelValue label="SUBJECTIVE" value={record.subjective} multiline />}
                        {record.objective && <LabelValue label="OBJECTIVE" value={record.objective} multiline />}
                        
                        {/* THE 'A' IN SOAP: ASSESSMENT & DIAGNOSIS */}
                        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
                        <Stack spacing={2}>
                          <Typography variant="caption" sx={{ fontWeight: 900, color: '#ef4444', letterSpacing: '0.1em' }}>ASSESSMENT & DIAGNOSIS</Typography>
                          {record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0 && (
                            <Box>
                              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, mb: 1, display: 'block' }}>ICD CODES</Typography>
                              <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                                  {record.diagnosis_icd_codes.map((item, i) => {
                                    let label = String(item);
                                    if (typeof item === 'object' && item !== null) {
                                      const obj = item as any;
                                      label = obj.description && obj.code 
                                        ? `${obj.description} — ${obj.code}` 
                                        : (obj.description || obj.code || String(item));
                                    }
                                    return (
                                      <Chip key={i} label={label} size="small" sx={{ fontWeight: 700, bgcolor: '#f1f5f9' }} />
                                    );
                                  })}
                              </Stack>
                            </Box>
                          )}
                          {record.assessment && <LabelValue label="ASSESSMENT NOTES" value={record.assessment} multiline bold />}
                          {record.diagnosis && <LabelValue label="FINAL DIAGNOSIS" value={record.diagnosis} bold />}
                        </Stack>

                        {/* THE 'P' IN SOAP: THE PLAN */}
                        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
                        <Stack spacing={2}>
                          <Typography variant="caption" sx={{ fontWeight: 900, color: '#10b981', letterSpacing: '0.1em' }}>PLAN & TREATMENT</Typography>
                          {record.plan_medications && <LabelValue label="MEDICATIONS" value={record.plan_medications} multiline bold />}
                          {record.plan_diagnostics && <LabelValue label="DIAGNOSTICS" value={record.plan_diagnostics} multiline />}
                          {record.plan_instructions && <LabelValue label="INSTRUCTIONS" value={record.plan_instructions} multiline />}
                          {record.plan_notes && <LabelValue label="PLAN NOTES" value={record.plan_notes} multiline />}
                        </Stack>
                      </Stack>
                    </Paper>
                  </>
                )}

                {/* Section: Attachments */}
                {hasAttachments && (
                  <>
                    <AuditSectionHeader icon={<DescriptionIcon sx={{ color: '#64748b' }} />} title="Clinical Attachments" />
                    <Paper elevation={0} sx={{ p: 2, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 1 }}>
                        {record.attachment_urls?.map((url, i) => (
                           <Button 
                            key={i} 
                            variant="outlined" 
                            size="small" 
                            href={url} 
                            target="_blank"
                            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
                           >
                             Laboratory Result #{i+1}
                           </Button>
                        ))}
                      </Stack>
                    </Paper>
                  </>
                )}

                {/* Section: Follow Up */}
                <AuditSectionHeader icon={<EventRepeatIcon sx={{ color: '#f59e0b' }} />} title="Scheduled Follow-Up" />
                <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                   {record.follow_up_date ? (
                      <Box>
                         <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 700, mb: 0.5 }}>
                            {format(new Date(record.follow_up_date), 'MMMM d, yyyy')}
                         </Typography>
                         <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Patients are informed and appointment is automatically provisioned for this date.
                         </Typography>
                      </Box>
                   ) : (
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: 500 }}>
                         None
                      </Typography>
                   )}
                </Paper>
              </Box>
            )}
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
