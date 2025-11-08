import React from 'react';
import { TextField, MenuItem } from '@mui/material';

interface GenderSelectProps {
  value: string;
  onChange: (value: string) => void;
  fullWidth?: boolean;
  label?: string;
}

export default function GenderSelect({ value, onChange, fullWidth = true, label = 'Gender' }: GenderSelectProps) {
  return (
    <TextField label={label} select value={value} onChange={(e) => onChange(e.target.value)} fullWidth={fullWidth}>
      <MenuItem value="">Select</MenuItem>
      <MenuItem value="MALE">Male</MenuItem>
      <MenuItem value="FEMALE">Female</MenuItem>
      <MenuItem value="OTHER">Other</MenuItem>
      <MenuItem value="PREFER_NOT_TO_SAY">Prefer not to say</MenuItem>
    </TextField>
  );
}

