import React from 'react';
import { List, ListItemButton, ListItemAvatar, Avatar, ListItemText, Paper, Box, TextField, InputAdornment, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { AdminPatientSummary } from '../logic/useAdminMedicalRecords';

export default function PatientsList({
  patients,
  selectedPatientId,
  searchTerm,
  onSearch,
  onSelect,
}: {
  patients: AdminPatientSummary[];
  selectedPatientId: string | null;
  searchTerm: string;
  onSearch: (term: string) => void;
  onSelect: (patientId: string) => void;
}) {
  return (
    <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Patients</Typography>
        <TextField
          placeholder="Search patients..."
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            )
          }}
          sx={{ mt: 1, width: '100%' }}
        />
      </Box>
      <Box sx={{ overflowY: 'auto' }}>
        <List>
          {patients.map((p) => (
            <ListItemButton
              key={p.id}
              selected={selectedPatientId === p.id}
              onClick={() => onSelect(p.id)}
            >
              <ListItemAvatar>
                <Avatar>{p.first_name.charAt(0)}</Avatar>
              </ListItemAvatar>
              <ListItemText primary={`${p.first_name} ${p.last_name}`} secondary={p.email} />
            </ListItemButton>
          ))}
          {patients.length === 0 && (
            <Typography variant="body2" sx={{ color: '#64748b', px: 2, py: 1 }}>No patients found</Typography>
          )}
        </List>
      </Box>
    </Paper>
  );
}



