import React from 'react';
import {
  Avatar,
  Box,
  CircularProgress,
  Divider,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

import { AdminVitalsPatient } from '../../../services/adminVitals.service';
import { getPatientDisplayName, getPatientRelationshipLabel, initialsFromName } from '../utils';

export interface PatientListPanelProps {
  patients: AdminVitalsPatient[];
  selectedPatientId: string | null;
  onSelect: (patientId: string) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  loading: boolean;
}

export default function PatientListPanel({
  patients,
  selectedPatientId,
  onSelect,
  searchTerm,
  onSearchChange,
  loading,
}: PatientListPanelProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        borderRadius: 3,
        border: '1px solid rgba(148, 163, 184, 0.35)',
        bgcolor: 'rgba(248, 250, 252, 0.9)',
        boxShadow: '0 12px 30px -15px rgba(15, 23, 42, 0.35)',
      }}
    >
      <Box>
        <Typography variant="overline" sx={{ color: '#6366f1', letterSpacing: 1, fontWeight: 700 }}>
          Patient Directory
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.5 }}>
          Manage Vitals
        </Typography>
        <TextField
          placeholder="Search patients..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            )
          }}
          sx={{
            mt: 2,
            width: '100%',
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              bgcolor: '#ffffff',
              boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.35)',
            },
          }}
        />
      </Box>
      <Divider sx={{ my: 1.5 }} />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : patients.length === 0 ? (
          <Typography variant="body2" sx={{ color: '#64748b', px: 2 }}>
            No patients found
          </Typography>
        ) : (
          <List sx={{ flex: 1, overflowY: 'auto', pr: 0.5 }}>
            {patients.map((patient) => (
              <ListItemButton
                key={patient.id}
                selected={selectedPatientId === patient.id}
                onClick={() => onSelect(patient.id)}
                sx={{
                  borderRadius: 2,
                  mb: 1,
                  alignItems: 'flex-start',
                  px: 1.5,
                  py: 1.25,
                  border: '1px solid rgba(99, 102, 241, 0.15)',
                  boxShadow: selectedPatientId === patient.id
                    ? '0 12px 30px -15px rgba(79, 70, 229, 0.65)'
                    : '0 10px 30px -18px rgba(15, 23, 42, 0.4)',
                  transition: 'all 0.2s ease',
                  bgcolor: selectedPatientId === patient.id ? 'rgba(79, 70, 229, 0.08)' : '#ffffff',
                  '&:hover': {
                    bgcolor: 'rgba(79, 70, 229, 0.12)',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <ListItemAvatar>
                  <Avatar
                    sx={{
                      bgcolor: 'rgba(79, 70, 229, 0.1)',
                      color: '#4338ca',
                      fontWeight: 700,
                    }}
                  >
                    {initialsFromName(patient.first_name, patient.last_name)}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e1b4b' }}>
                      {getPatientDisplayName(patient)}
                    </Typography>
                  }
                  secondary={
                    <Box>
                      {patient.email ? (
                        <Typography variant="body2" sx={{ color: '#6366f1', fontWeight: 600 }}>
                          {patient.email}
                        </Typography>
                      ) : null}
                      {(() => {
                        const relationshipLabel = getPatientRelationshipLabel(patient);
                        if (!relationshipLabel) return null;

                        return (
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            {relationshipLabel}
                          </Typography>
                        );
                      })()}
                      {patient.relationship_to_user && patient.relationship_to_user !== 'SELF' && patient.primary_email ? (
                        <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                          Primary Email: {patient.primary_email}
                        </Typography>
                      ) : null}
                    </Box>
                  }
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>
    </Paper>
  );
}
