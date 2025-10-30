import React from 'react';
import { Grid, TextField } from '@mui/material';

interface Props {
  bio: string;
  education: string;
  onChange: (field: 'bio' | 'education', value: string) => void;
}

const DoctorOptionalDetails: React.FC<Props> = ({ bio, education, onChange }) => {
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <TextField
          label="Bio"
          value={bio}
          onChange={(e) => onChange('bio', e.target.value)}
          fullWidth
          multiline
          minRows={3}
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Education"
          value={education}
          onChange={(e) => onChange('education', e.target.value)}
          fullWidth
        />
      </Grid>
    </Grid>
  );
};

export default DoctorOptionalDetails;

