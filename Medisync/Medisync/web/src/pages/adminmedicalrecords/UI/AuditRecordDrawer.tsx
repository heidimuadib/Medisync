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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../services/api';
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
  fetchCaseHistory: (caseId: string) => Promise<MedicalRecord[]>;
};

// Safe date formatter to prevent RangeError: Invalid time value
const safeFormat = (dateValue: any, formatStr: string, fallback: string = 'N/A') => {
  if (!dateValue) return fallback;
  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return fallback;
    return format(date, formatStr);
  } catch (e) {
    return fallback;
  }
};

export default function AuditRecordDrawer({ open, onClose, record, fetchCaseHistory }: AuditRecordDrawerProps) {
  const [showSensitive, setShowSensitive] = useState(false);
  const [history, setHistory] = useState<MedicalRecord[]>([]);
  const [activeRecord, setActiveRecord] = useState<MedicalRecord | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (open && record?.case_id) {
       setLoadingHistory(true);
       fetchCaseHistory(record.case_id)
         .then(data => {
            setHistory(data);
            setActiveRecord(data[0] || null); // Default to newest
         })
         .finally(() => setLoadingHistory(false));
    } else if (!open) {
      setShowSensitive(false);
      setHistory([]);
      setActiveRecord(null);
    }
  }, [open, record, fetchCaseHistory]);

  if (!record) return null;

  // Use the currently selected visit record for details, fallback to the summary record
  const current = activeRecord || record;

  // Ensure we check for clinical data reliably
  const hasSoap = !!(current.subjective || current.objective || current.assessment || current.plan_diagnostics || current.plan_medications || current.plan_instructions || current.plan_notes);
  const hasDiagnosis = !!(current.diagnosis || (current.diagnosis_icd_codes && Array.isArray(current.diagnosis_icd_codes) && current.diagnosis_icd_codes.length > 0));
  
  // Backend returns laboratory_results_urls, frontend uses attachment_urls. Check both.
  const attachments = current.laboratory_results_urls || current.attachment_urls;
  const hasAttachments = !!(attachments && Array.isArray(attachments) && attachments.length > 0);
  
  const hasVitals = !!(current.systolic_bp || current.diastolic_bp || current.temperature_c || current.heart_rate_bpm || current.respiratory_rate_bpm || current.weight_kg || current.height_cm || current.oxygen_saturation_pct);
  
  const hasSensitiveData = hasSoap || hasDiagnosis || hasAttachments || !!current.follow_up_date || hasVitals || !!current.chief_complaint;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { 
          width: { xs: '100%', sm: 650 },
          bgcolor: '#f8fafc',
          borderLeft: '1px solid #e2e8f0',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.1)'
        }
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Compact Modern Sticky Header Section */}
        <Box sx={{ 
          p: 2.5, 
          px: 3.5, 
          bgcolor: 'rgba(255, 255, 255, 0.85)', 
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 0.75, 
                bgcolor: 'rgba(16, 185, 129, 0.1)', 
                px: 1.5, 
                py: 0.25, 
                borderRadius: '100px',
                border: '1px solid rgba(16, 185, 129, 0.2)'
              }}>
                <ShieldIcon sx={{ color: '#10b981', fontSize: 13 }} />
                <Typography variant="caption" sx={{ fontWeight: 800, color: '#059669', letterSpacing: '0.05em', fontSize: '0.65rem' }}>
                  SUPERADMIN AUDIT MODE
                </Typography>
              </Box>
            </Stack>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em', mb: 0.25, fontSize: '1.4rem' }}>
               {record.case_title || 'Clinical Case Detail'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 500, fontSize: '0.8rem' }}>
               Viewing permanent medical problem thread and visit history
            </Typography>
          </Box>
          <IconButton 
            onClick={onClose} 
            sx={{ 
              bgcolor: '#f1f5f9', 
              color: '#64748b',
              width: 32,
              height: 32,
              '&:hover': { bgcolor: '#e2e8f0', color: '#0f172a', transform: 'rotate(90deg)' },
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>


        {/* Scrollable Content Body */}
        <Box sx={{ p: 4, pt: 3, flex: 1, overflowY: 'auto', '&::-webkit-scrollbar': { width: 6 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#e2e8f0', borderRadius: 10 } }}>


        {/* 1. Case Timeline Selection */}
        <AuditSectionHeader icon={<HistoryToggleOffIcon sx={{ color: '#3b82f6' }} />} title="Case Visit Timeline" />
        <Paper elevation={0} sx={{ p: 2, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'rgba(255, 255, 255, 0.6)' }}>
          {loadingHistory ? (
             <Typography variant="caption" sx={{ color: '#94a3b8', p: 2, display: 'block', textAlign: 'center' }}>Loading case history...</Typography>
          ) : (
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1, px: 1, '&::-webkit-scrollbar': { height: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#e2e8f0', borderRadius: 2 } }}>
              {history.map((h, i) => (
                <Button
                  key={h.record_id}
                  onClick={() => {
                    setActiveRecord(h);
                    setShowSensitive(false); // Reset reveal when switching visit
                  }}
                  variant={activeRecord?.record_id === h.record_id ? "contained" : "outlined"}
                  sx={{
                    flexShrink: 0,
                    borderRadius: '16px',
                    px: 3,
                    py: 1,
                    minWidth: 140,
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    textTransform: 'none',
                    bgcolor: activeRecord?.record_id === h.record_id ? '#1e293b' : 'white',
                    color: activeRecord?.record_id === h.record_id ? 'white' : '#64748b',
                    borderColor: activeRecord?.record_id === h.record_id ? '#1e293b' : '#e2e8f0',
                    '&:hover': {
                      bgcolor: activeRecord?.record_id === h.record_id ? '#0f172a' : '#f1f5f9',
                    }
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 900, opacity: 0.8 }}>
                    {i === history.length - 1 ? 'INITIAL VISIT' : `FOLLOW-UP #${history.length - 1 - i}`}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {safeFormat(h.visit_date, 'MMM d, yyyy')}
                  </Typography>
                </Button>
              ))}
            </Stack>
          )}
        </Paper>

        {/* 2. Patient & Metadata for current visit */}
        <AuditSectionHeader icon={<PersonIcon sx={{ color: '#3b82f6' }} />} title="Visit Context Metadata" />
        <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <LabelValue label="PATIENT NAME" value={`${record.patient_first_name} ${record.patient_last_name}`} bold />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="CONSULTING DOCTOR" value={`Dr. ${current.doctor_first_name} ${current.doctor_last_name}`} bold />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="VISIT TIMESTAMP" value={`${safeFormat(current.visit_date, 'MMM d, yyyy')} ${current.visit_time || ''}`} icon={<CalendarMonthIcon fontSize="small" sx={{ color: '#94a3b8' }} />} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LabelValue label="RECORD ID" value={`#${current.record_id.slice(0, 8)}`} />
            </Grid>
          </Grid>
        </Paper>

        {/* 3. GATED SECTION: SENSITIVE CLINICAL DATA */}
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
                    Consultation Content Gated
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                    Audit trail for this specific visit is protected for privacy.
                  </Typography>
                </Box>
                <Button 
                  variant="contained" 
                  startIcon={<VisibilityIcon />}
                  onClick={() => setPasswordPromptOpen(true)}
                  sx={{ 
                    borderRadius: '12px', 
                    px: 4, 
                    py: 1, 
                    fontWeight: 700, 
                    bgcolor: '#1e293b',
                    '&:hover': { bgcolor: '#0f172a' }
                  }}
                >
                  Reveal Clinical Audit
                </Button>
              </Paper>
            ) : (
              <Box sx={{ animation: 'fadeIn 0.3s ease' }}>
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
                      {current.chief_complaint || 'General Consultation'}
                   </Typography>
                </Paper>

                {/* 2. Vitals Section */}
                <AuditSectionHeader icon={<MonitorHeartIcon sx={{ color: '#ec4899' }} />} title="Clinical Vitals" />
                <Paper elevation={0} sx={{ p: 3, mb: 4, borderRadius: '24px', border: '1px solid #e2e8f0', bgcolor: 'white' }}>
                   {hasVitals ? (
                     <Grid container spacing={3}>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="BLOOD PRESSURE" value={current.systolic_bp ? `${current.systolic_bp}/${current.diastolic_bp} mmHg` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="HEART RATE" value={current.heart_rate_bpm ? `${current.heart_rate_bpm} bpm` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="TEMPERATURE" value={current.temperature_c ? `${current.temperature_c} °C` : 'Not taken'} bold />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="RESPIRATORY" value={current.respiratory_rate_bpm ? `${current.respiratory_rate_bpm} breath/min` : 'Not taken'} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="SPO2" value={current.oxygen_saturation_pct ? `${current.oxygen_saturation_pct}%` : 'Not taken'} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                           <LabelValue label="WEIGHT/HEIGHT" value={current.weight_kg ? `${current.weight_kg}kg / ${current.height_cm}cm` : 'Not recorded'} />
                        </Grid>
                        {current.vitals_notes && (
                          <Grid item xs={12}>
                             <LabelValue label="VITALS NOTES" value={current.vitals_notes} multiline />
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
                        {current.subjective && <LabelValue label="SUBJECTIVE" value={current.subjective} multiline />}
                        {current.objective && <LabelValue label="OBJECTIVE" value={current.objective} multiline />}
                        
                        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
                        <Stack spacing={2}>
                          <Typography variant="caption" sx={{ fontWeight: 900, color: '#ef4444', letterSpacing: '0.1em' }}>ASSESSMENT & DIAGNOSIS</Typography>
                          {current.diagnosis_icd_codes && current.diagnosis_icd_codes.length > 0 && (
                            <Box>
                              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, mb: 1, display: 'block' }}>ICD CODES</Typography>
                              <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                                  {current.diagnosis_icd_codes.map((item, i) => {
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
                          {current.assessment && <LabelValue label="ASSESSMENT NOTES" value={current.assessment} multiline bold />}
                          {current.diagnosis && <LabelValue label="FINAL DIAGNOSIS" value={current.diagnosis} bold />}
                        </Stack>

                        <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
                        <Stack spacing={2}>
                          <Typography variant="caption" sx={{ fontWeight: 900, color: '#10b981', letterSpacing: '0.1em' }}>PLAN & TREATMENT</Typography>
                          {current.plan_medications && <LabelValue label="MEDICATIONS" value={current.plan_medications} multiline bold />}
                          {current.plan_diagnostics && <LabelValue label="DIAGNOSTICS" value={current.plan_diagnostics} multiline />}
                          {current.plan_instructions && <LabelValue label="INSTRUCTIONS" value={current.plan_instructions} multiline />}
                          {current.plan_notes && <LabelValue label="PLAN NOTES" value={current.plan_notes} multiline />}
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
                        {(attachments || []).map((url: string, i: number) => (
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
                   {current.follow_up_date ? (
                      <Box>
                         <Typography variant="body2" sx={{ color: '#1e293b', fontWeight: 700, mb: 0.5 }}>
                            {safeFormat(current.follow_up_date, 'MMMM d, yyyy')}
                         </Typography>
                         <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Follow-up appointment is provisioned for this date.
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
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#1e293b' }}>{safeFormat(current.created_at, 'MMM d, yyyy • h:mm a')}</Typography>
            </Stack>
            <Divider />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>LAST UPDATED</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#1e293b' }}>{safeFormat(current.updated_at, 'MMM d, yyyy • h:mm a')}</Typography>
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
             Close Audit View
           </Button>
        </Box>
        </Box>
      </Box>
      {passwordPromptOpen && user && (
        <PasswordPromptDialog
          open={passwordPromptOpen}
          onClose={() => setPasswordPromptOpen(false)}
          onSuccess={() => {
            setPasswordPromptOpen(false);
            setShowSensitive(true);
          }}
          userEmail={user?.email || ''}
        />
      )}
    </Drawer>
  );
}

function PasswordPromptDialog({ open, onClose, onSuccess, userEmail }: { open: boolean, onClose: () => void, onSuccess: () => void, userEmail: string }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!password) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/login', { email: userEmail, password });
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Incorrect password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: '20px' } }}>
      <DialogTitle sx={{ fontWeight: 800, color: '#1e293b' }}>Security Verification</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 3, color: '#64748b' }}>
          Please enter your password to view sensitive clinical data. This action is audited.
        </Typography>
        <TextField
          autoFocus
          margin="dense"
          label="Password"
          type="password"
          fullWidth
          variant="outlined"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
          error={!!error}
          helperText={error}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
        />
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={onClose} color="inherit" disabled={loading} sx={{ fontWeight: 700, borderRadius: '10px' }}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={loading || !password} sx={{ fontWeight: 700, borderRadius: '10px', boxShadow: 'none' }}>
          {loading ? 'Verifying...' : 'Verify Access'}
        </Button>
      </DialogActions>
    </Dialog>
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
