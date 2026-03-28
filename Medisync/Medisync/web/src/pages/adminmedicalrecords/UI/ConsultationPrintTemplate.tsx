import React from 'react';
import { Box, Typography, Grid, Divider, Stack } from '@mui/material';
import { MedicalRecord, MedicalVitals } from '../logic/useAdminMedicalRecords';
import { format } from 'date-fns';

interface Props {
  record: MedicalRecord;
  vitals?: MedicalVitals;
  patientName?: string;
  doctorName?: string;
  patientAge?: string | number;
}

export default function ConsultationPrintTemplate({ record, vitals, patientName, doctorName, patientAge }: Props) {
  const displayDoctor = doctorName || `${record.doctor_first_name} ${record.doctor_last_name}` || 'DR. JONAH CHRISTI MIÑOZA-ANCOG';
  
  return (
    <Box sx={{ 
      p: 6, 
      bgcolor: 'white', 
      color: 'black', 
      minHeight: '100vh', 
      display: 'none', 
      fontFamily: '"Times New Roman", Times, serif',
      '@media print': { display: 'block' } 
    }}>
      {/* Header Section */}
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
          {displayDoctor.toUpperCase()}
        </Typography>
        <Typography variant="body2" sx={{ fontStyle: 'italic', mb: 1 }}>
          Diplomate , Family and Community Medicine
        </Typography>
        <Divider sx={{ borderBottomWidth: 2, borderColor: 'black', mb: 3 }} />
      </Box>

      {/* Patient Info Section */}
      <Grid container spacing={1} sx={{ mb: 4 }}>
        <Grid item xs={7}>
          <Box sx={{ display: 'flex', borderBottom: '1px solid black', pb: 0.5 }}>
            <Typography variant="body1" sx={{ fontWeight: 600, mr: 1 }}>Name:</Typography>
            <Typography variant="body1" sx={{ flex: 1 }}>{patientName || '__________________________'}</Typography>
          </Box>
        </Grid>
        <Grid item xs={2.5}>
          <Box sx={{ display: 'flex', borderBottom: '1px solid black', pb: 0.5, ml: 1 }}>
            <Typography variant="body1" sx={{ fontWeight: 600, mr: 1 }}>Age:</Typography>
            <Typography variant="body1" sx={{ flex: 1 }}>{patientAge || '_____'}</Typography>
          </Box>
        </Grid>
        <Grid item xs={2.5}>
          <Box sx={{ display: 'flex', borderBottom: '1px solid black', pb: 0.5, ml: 1 }}>
            <Typography variant="body1" sx={{ fontWeight: 600, mr: 1 }}>Sex:</Typography>
            <Typography variant="body1" sx={{ flex: 1 }}>{'_____'}</Typography>
          </Box>
        </Grid>

        <Grid item xs={7}>
          <Box sx={{ display: 'flex', borderBottom: '1px solid black', pb: 0.5, mt: 1 }}>
            <Typography variant="body1" sx={{ fontWeight: 600, mr: 1 }}>Address:</Typography>
            <Typography variant="body1" sx={{ flex: 1 }}>{'_______________________'}</Typography>
          </Box>
        </Grid>
        <Grid item xs={5}>
          <Box sx={{ display: 'flex', borderBottom: '1px solid black', pb: 0.5, mt: 1, ml: 1 }}>
            <Typography variant="body1" sx={{ fontWeight: 600, mr: 1 }}>Date:</Typography>
            <Typography variant="body1" sx={{ flex: 1 }}>{format(new Date(record.visit_date || record.created_at), 'MMM dd, yyyy')}</Typography>
          </Box>
        </Grid>
      </Grid>

      {/* Prescription Content Section */}
      <Box sx={{ minHeight: '500px', position: 'relative', pt: 2 }}>
        <Typography variant="h3" sx={{ position: 'absolute', left: 0, top: 0, fontWeight: 500, fontFamily: 'serif' }}>
          ℞
        </Typography>
        
        <Box sx={{ ml: 8, mt: 4 }}>
          {record.plan_diagnostics && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="body1" sx={{ fontWeight: 700, mb: 1, textTransform: 'uppercase' }}>DIAGNOSTICS:</Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-line', ml: 2 }}>{record.plan_diagnostics}</Typography>
            </Box>
          )}

          {record.plan_medications && (
            <Box>
              <Typography variant="body1" sx={{ fontWeight: 700, mb: 1, textTransform: 'uppercase' }}>MEDICATION:</Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-line', ml: 2 }}>{record.plan_medications}</Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Footer Section */}
      <Box sx={{ mt: 'auto', pt: 4 }}>
        <Grid container justifyContent="space-between" alignItems="flex-end">
          <Grid item xs={5}>
             <Box sx={{ mb: 2 }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>Next Follow Up:</Typography>
                <Box sx={{ borderBottom: '1px dashed black', minWidth: '150px', mt: 1, pb: 0.5 }}>
                  {record.follow_up_date ? format(new Date(record.follow_up_date), 'MMM dd, yyyy') : '________________'}
                </Box>
             </Box>
          </Grid>
          
          <Grid item xs={5} sx={{ textAlign: 'right' }}>
            <Typography variant="body1" sx={{ fontWeight: 700, borderBottom: '1px solid black', display: 'inline-block', minWidth: '250px', mb: 0.5 }}>
              {displayDoctor.toUpperCase()}
            </Typography>
            <Typography variant="body2" sx={{ display: 'block' }}>Licence No. 0154574</Typography>
            <Typography variant="body2" sx={{ display: 'block' }}>PTR No. 1787609</Typography>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
