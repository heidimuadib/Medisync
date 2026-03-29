import React from 'react';
import { Grid, TextField, Typography, FormGroup, FormControlLabel, Checkbox, Divider, Alert } from '@mui/material';
import DoctorOptionalDetails from './DoctorOptionalDetails';

interface Props {
  formData: any;
  onChange: (field: string) => (e: any) => void;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}

const WEEKDAY_LABELS: { key: string; label: string }[] = [
  { key: 'MON', label: 'Mon' },
  { key: 'TUE', label: 'Tue' },
  { key: 'WED', label: 'Wed' },
  { key: 'THU', label: 'Thu' },
  { key: 'FRI', label: 'Fri' },
  { key: 'SAT', label: 'Sat' },
  { key: 'SUN', label: 'Sun' },
];

const DoctorProfessionalStep: React.FC<Props> = ({ formData, onChange, setFormData }) => {
  // ...
  return (
    <>
      <Typography variant="subtitle1">Professional Info</Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            label="Specialization"
            value={formData.specialization}
            onChange={onChange('specialization')}
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label="License Number"
            value={formData.license_number}
            onChange={onChange('license_number')}
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label="Clinic"
            value={formData.clinic}
            onChange={onChange('clinic')}
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <TextField
            label="Consultation Fee"
            type="number"
            value={formData.fee}
            onChange={onChange('fee')}
            fullWidth
            inputProps={{ min: 0 }}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <TextField
            label="PTR Number"
            value={formData.ptr}
            onChange={onChange('ptr')}
            fullWidth
            placeholder="Professional Tax Receipt"
          />
        </Grid>
      </Grid>
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle1">Optional</Typography>
      <DoctorOptionalDetails
        bio={formData.bio}
        education={formData.education}
        onChange={(field, value) => setFormData((prev: any) => ({ ...prev, [field]: value }))}
      />
    </>
  );
};

export default DoctorProfessionalStep;
