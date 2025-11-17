import React, { useMemo } from 'react';
import {
  List,
  ListItemButton,
  ListItemAvatar,
  Avatar,
  ListItemText,
  Paper,
  Box,
  TextField,
  InputAdornment,
  Typography,
  Chip,
  Divider,
  Stack,
  Tooltip,
  IconButton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import ClearIcon from '@mui/icons-material/Clear';
import { AdminPatientSummary } from '../logic/useAdminMedicalRecords';
import { getAMRPatientRelationshipLabel } from '../utils/patientDisplay';

type PatientsListProps = {
  patients: AdminPatientSummary[];
  selectedPatientId: string | null;
  searchTerm: string;
  onSearch: (term: string) => void;
  onSelect: (patientId: string) => void;
  onClearSelection: () => void;
  loading: boolean;
};

export default function PatientsList({
  patients,
  selectedPatientId,
  searchTerm,
  onSearch,
  onSelect,
  onClearSelection,
  loading,
}: PatientsListProps) {
  const selectedPatient = useMemo(() => patients.find((p) => p.id === selectedPatientId) ?? null, [patients, selectedPatientId]);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
      }}
    >
      <Stack spacing={1.5}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: -0.2 }}>Patients</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {loading ? 'Loading patients…' : `Viewing ${patients.length} patient${patients.length === 1 ? '' : 's'}`}
            </Typography>
          </Box>
          {selectedPatient ? (
            <Tooltip title="Clear selection">
              <Chip
                size="small"
                color="primary"
                onDelete={onClearSelection}
                deleteIcon={<ClearIcon fontSize="small" />}
                label={`${selectedPatient.firstName} ${selectedPatient.lastName}`}
              />
            </Tooltip>
          ) : null}
        </Box>

        <TextField
          placeholder="Search patients by name or email…"
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: searchTerm ? (
              <InputAdornment position="end">
                <IconButton edge="end" size="small" onClick={() => onSearch('')}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          }}
          sx={{ width: '100%' }}
        />
      </Stack>

      <Divider />

      <Box sx={{ overflowY: 'auto', flex: 1 }}>
        {patients.length === 0 && !loading ? (
          <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>No patients found</Typography>
            <Typography variant="body2">Try adjusting your search filters.</Typography>
          </Box>
        ) : (
          <List sx={{ pt: 0 }}>
            {patients.map((p) => {
              const initials = `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.trim() || 'P';
              return (
                <ListItemButton
                  key={p.id}
                  selected={selectedPatientId === p.id}
                  onClick={() => onSelect(p.id)}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    '&.Mui-selected': {
                      backgroundColor: 'primary.lighter',
                      '&:hover': { backgroundColor: 'primary.light' },
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        bgcolor: selectedPatientId === p.id ? 'primary.main' : 'primary.light',
                        color: selectedPatientId === p.id ? '#fff' : 'primary.dark',
                        fontWeight: 600,
                      }}
                    >
                      {initials.toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {p.firstName} {p.lastName}
                      </Typography>
                    }
                    secondary={
                      <>
                        <Typography component="div" variant="body2" sx={{ color: 'text.secondary' }}>
                          {p.email || 'No email'}
                        </Typography>
                        {(() => {
                          const rel = getAMRPatientRelationshipLabel(p);
                          if (!rel) return null;
                          return (
                            <Typography component="div" variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                              {rel}
                            </Typography>
                          );
                        })()}
                        {p.relationshipToUser && p.relationshipToUser !== 'SELF' && p.primaryPatient?.email ? (
                          <Typography component="div" variant="caption" sx={{ color: 'text.disabled' }}>
                            Primary Email: {p.primaryPatient.email}
                          </Typography>
                        ) : null}
                      </>
                    }
                  />
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Select a patient to view record timeline
        </Typography>
        <Chip
          label={loading ? 'Refreshing…' : 'Refresh'}
          onClick={() => onSearch(searchTerm)}
          size="small"
          icon={<RefreshIcon fontSize="small" />}
          variant="outlined"
          clickable
        />
      </Box>
    </Paper>
  );
}



