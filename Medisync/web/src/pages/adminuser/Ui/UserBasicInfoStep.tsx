import React from 'react';
import { Grid, TextField, Typography, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import PhilippineAddressSelector, { AddressValue } from './PhilippineAddressSelector';

interface Props {
  formData: any;
  onChange: (field: string) => (e: any) => void;
  setDobModalOpen: (open: boolean) => void;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  isEditing: boolean;
}

const UserBasicInfoStep: React.FC<Props> = ({ formData, onChange, setDobModalOpen, setFormData, isEditing }) => {
  const formatDobForDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <>
      <Typography variant="subtitle1">Basic Information</Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            label="Email"
            type="email"
            value={formData.email}
            onChange={onChange('email')}
            required
            autoComplete="off"
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={6}>
          {!isEditing && (
            <TextField
              label="Password"
              type="password"
              value={formData.password}
              onChange={onChange('password')}
              required
              autoComplete="new-password"
              fullWidth
            />
          )}
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label="First Name"
            value={formData.first_name}
            onChange={onChange('first_name')}
            required
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label={formData.role === 'DOCTOR' ? 'Middle Name (optional)' : 'Middle Name'}
            value={formData.middle_name}
            onChange={onChange('middle_name')}
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label="Last Name"
            value={formData.last_name}
            onChange={onChange('last_name')}
            required
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label={formData.role === 'DOCTOR' ? 'Phone (optional)' : 'Phone'}
            value={formData.phone}
            onChange={onChange('phone')}
            fullWidth
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>{formData.role === 'DOCTOR' ? 'Gender (optional)' : 'Gender'}</InputLabel>
            <Select
              value={formData.gender}
              label={formData.role === 'DOCTOR' ? 'Gender (optional)' : 'Gender'}
              onChange={onChange('gender')}
            >
              <MenuItem value="MALE">Male</MenuItem>
              <MenuItem value="FEMALE">Female</MenuItem>
              <MenuItem value="OTHER">Other</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label={formData.role === 'DOCTOR' ? 'Birth Date (optional)' : 'Birth Date'}
            value={formatDobForDisplay(formData.date_of_birth)}
            onClick={() => setDobModalOpen(true)}
            fullWidth
            InputLabelProps={{ shrink: true }}
            placeholder="Select Birth Date"
            inputProps={{ readOnly: true }}
          />
        </Grid>
        <Grid item xs={12}>
          <Typography variant="subtitle2" sx={{ mt: 1 }}>
            Address {formData.role === 'DOCTOR' ? '(required)' : formData.role === 'PATIENT' ? '(required)' : '(optional)'}
          </Typography>
          <PhilippineAddressSelector
            value={formData.addressParts as AddressValue}
            onChange={(val) => setFormData((prev: any) => ({ ...prev, addressParts: val }))}
            required={formData.role === 'PATIENT' || formData.role === 'DOCTOR'}
          />
        </Grid>
      </Grid>
      <Typography variant="subtitle1">Account Details</Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>Role</InputLabel>
            <Select
              value={formData.role}
              onChange={onChange('role')}
              label="Role"
            >
              <MenuItem value="ADMIN">Admin</MenuItem>
              <MenuItem value="DOCTOR">Doctor</MenuItem>
              <MenuItem value="PATIENT">Patient</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>
    </>
  );
};

export default UserBasicInfoStep;

