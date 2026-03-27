import React from 'react';
import { Box, Typography, Grid, Divider, Stack } from '@mui/material';
import { MedicalRecord, MedicalVitals } from '../logic/useAdminMedicalRecords';
import { format } from 'date-fns';

interface Props {
  record: MedicalRecord;
  vitals?: MedicalVitals;
  patientName?: string;
  doctorName?: string;
}

export default function ConsultationPrintTemplate({ record, vitals, patientName, doctorName }: Props) {
  return (
    <Box sx={{ p: 4, bgcolor: 'white', color: 'black', minHeight: '100vh', display: 'none', '@media print': { display: 'block' } }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 4, borderBottom: '2px solid black', pb: 2 }}>
        <Box>
           <Typography variant="h5" sx={{ fontWeight: 800 }}>GSY PHARMA</Typography>
           <Typography variant="body2">Medical Consultation Record</Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
           <Typography variant="body2">Date: {format(new Date(record.visit_date || record.created_at), 'MMM dd, yyyy')}</Typography>
           <Typography variant="body2">Record ID: #{record.record_id.slice(0, 8)}</Typography>
        </Box>
      </Stack>

      {/* Patient Info */}
      <Box sx={{ mb: 4, p: 2, border: '1px solid #eee', borderRadius: '8px' }}>
         <Grid container spacing={2}>
            <Grid item xs={6}>
               <Typography variant="caption" sx={{ fontWeight: 700 }}>PATIENT NAME</Typography>
               <Typography variant="body1">{patientName || 'N/A'}</Typography>
            </Grid>
            <Grid item xs={6}>
               <Typography variant="caption" sx={{ fontWeight: 700 }}>ATTENDING DOCTOR</Typography>
               <Typography variant="body1">{doctorName || `${record.doctor_first_name} ${record.doctor_last_name}`}</Typography>
            </Grid>
         </Grid>
      </Box>

      {/* Vitals */}
      {vitals && (
        <Box sx={{ mb: 4 }}>
           <Typography variant="subtitle2" sx={{ fontWeight: 800, borderBottom: '1px solid black', mb: 1.5 }}>VITALS</Typography>
           <Grid container spacing={2}>
              <Grid item xs={2}>
                <Typography variant="caption">WT: {vitals.weight_kg}kg</Typography>
              </Grid>
              <Grid item xs={2}>
                <Typography variant="caption">HT: {vitals.height_cm}cm</Typography>
              </Grid>
              <Grid item xs={3}>
                <Typography variant="caption">BP: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg</Typography>
              </Grid>
              <Grid item xs={2}>
                <Typography variant="caption">TEMP: {vitals.temperature_c}°C</Typography>
              </Grid>
              <Grid item xs={3}>
                <Typography variant="caption">HR: {vitals.heart_rate_bpm} bpm</Typography>
              </Grid>
           </Grid>
        </Box>
      )}

      {/* SOAP Section */}
      <Box sx={{ mb: 4 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, borderBottom: '1px solid black', mb: 1.5 }}>CLINICAL ASSESSMENT (SOAP)</Typography>
          <Stack spacing={2}>
             <Box>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>SUBJECTIVE:</Typography>
                <Typography variant="body2">{record.subjective || record.chief_complaint || 'N/A'}</Typography>
             </Box>
             <Box>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>OBJECTIVE:</Typography>
                <Typography variant="body2">{record.objective || 'N/A'}</Typography>
             </Box>
             <Box>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>ASSESSMENT / DIAGNOSIS:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{record.assessment || record.diagnosis || 'N/A'}</Typography>
                {record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0 && (
                  <Typography variant="caption" sx={{ fontStyle: 'italic', color: '#666' }}>
                    ICD Codes: {record.diagnosis_icd_codes.join(', ')}
                  </Typography>
                )}
             </Box>
          </Stack>
      </Box>

      {/* Plan Section */}
      <Box sx={{ mb: 4 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, borderBottom: '1px solid black', mb: 1.5 }}>TREATMENT PLAN</Typography>
          <Grid container spacing={3}>
             <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>MEDICATIONS / PRESCRIPTION:</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{record.plan_medications || record.treatment_prescription || 'N/A'}</Typography>
             </Grid>
             <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>LABORATORY / DIAGNOSTICS:</Typography>
                <Typography variant="body2">{record.plan_diagnostics || record.lab_requests || 'N/A'}</Typography>
             </Grid>
             <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>INSTRUCTIONS:</Typography>
                <Typography variant="body2">{record.plan_instructions || record.plan_notes || record.notes || 'N/A'}</Typography>
             </Grid>
          </Grid>
      </Box>

      {/* Footer / Signature */}
      <Box sx={{ mt: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
         <Box>
            <Typography variant="caption">Follow-up: {record.follow_up_date ? format(new Date(record.follow_up_date), 'MMM dd, yyyy') : 'As needed'}</Typography>
         </Box>
         <Box sx={{ textAlign: 'center', width: 250 }}>
            <Box sx={{ borderBottom: '1px solid black', mb: 0.5 }} />
            <Typography variant="caption" sx={{ fontWeight: 700 }}>DOCTOR'S SIGNATURE</Typography>
            <Typography variant="caption" sx={{ display: 'block' }}>PRC License No: ___________</Typography>
         </Box>
      </Box>
    </Box>
  );
}
