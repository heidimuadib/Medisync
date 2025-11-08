import React from 'react';
import { Box, TextField, MenuItem, Typography, Button } from '@mui/material';
import PatientDetailCard from './PatientDetailCard';

interface DependentSelectorProps {
  existingDependents: any[];
  selectedDependentId: string;
  createNewDependent: boolean;
  onSelectDependent: (id: string) => void;
  onCreateNew: () => void;
}

export default function DependentSelector({
  existingDependents,
  selectedDependentId,
  createNewDependent,
  onSelectDependent,
  onCreateNew,
}: DependentSelectorProps) {
  if (existingDependents.length === 0) return null;

  return (
    <>
      <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 600 }}>Select Existing Dependent</Typography>
      <TextField
        select
        label="Dependent"
        value={selectedDependentId}
        onChange={(e) => onSelectDependent(e.target.value)}
        fullWidth
      >
        <MenuItem value="">-- Select dependent --</MenuItem>
        {existingDependents.map((d) => (
          <MenuItem key={d.id} value={String(d.id)}>
            {(d.first_name || d.firstName || '')} {(d.last_name || d.lastName || '')} ({d.relationship_to_user || d.relationship || 'DEPENDENT'})
          </MenuItem>
        ))}
      </TextField>
      {selectedDependentId && (
        <Box sx={{ mt: 2 }}>
          {(() => {
            const dep = existingDependents.find((d) => String(d.id) === String(selectedDependentId));
            if (!dep) return null;
            return <PatientDetailCard patient={dep} title="Confirm Dependent Details" showSuccessMessage />;
          })()}
        </Box>
      )}
      <Button size="small" onClick={onCreateNew} sx={{ mt: 1 }}>
        + Add new dependent
      </Button>
    </>
  );
}

