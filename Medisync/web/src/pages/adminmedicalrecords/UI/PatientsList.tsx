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
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        borderRadius: '32px', // More rounded
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.3)', // More transparent
        backdropFilter: 'blur(24px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
      }}
    >
      <Stack spacing={2.5}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>Patients</Typography>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
              {loading ? 'Loading...' : `${patients.length} patient${patients.length === 1 ? '' : 's'}`}
            </Typography>
          </Box>
          {selectedPatient ? (
            <Tooltip title="Clear selection">
              <Chip
                size="small"
                onDelete={onClearSelection}
                deleteIcon={<ClearIcon style={{ color: '#ef4444' }} fontSize="small" />}
                label={`${selectedPatient.firstName} ${selectedPatient.lastName}`}
                sx={{
                  bgcolor: 'rgba(254, 226, 226, 0.8)',
                  color: '#ef4444',
                  fontWeight: 700,
                  borderRadius: '12px',
                  border: '1px solid rgba(254, 202, 202, 0.5)',
                  backdropFilter: 'blur(4px)',
                  '& .MuiChip-deleteIcon': {
                    color: '#ef4444',
                    '&:hover': { color: '#dc2626' }
                  }
                }}
              />
            </Tooltip>
          ) : null}
        </Box>

        <TextField
          placeholder="Search patients..."
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} />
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
          sx={{
            width: '100%',
            '& .MuiOutlinedInput-root': {
              borderRadius: '20px', // Pill shape
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              border: '1px solid rgba(255,255,255,0.6)',
              transition: 'all 0.3s ease',
              '& fieldset': { border: 'none' }, // Remove default border
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.7)',
                boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
                transform: 'translateY(-1px)'
              },
              '&.Mui-focused': {
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.5)',
              },
            }
          }}
        />
      </Stack>

      <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.4)' }} />

      <Box sx={{
        overflowY: 'auto',
        flex: 1,
        pr: 1,
        mx: -1,
        px: 1,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {patients.length === 0 && !loading ? (
          <Box sx={{ py: 8, textAlign: 'center', color: '#94a3b8' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>No patients found</Typography>
            <Typography variant="body2">Try adjusting your search filters.</Typography>
          </Box>
        ) : (
          <List sx={{ pt: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {patients.map((p) => {
              const initials = `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.trim() || 'P';
              const isSelected = selectedPatientId === p.id;
              return (
                <ListItemButton
                  key={p.id}
                  selected={isSelected}
                  onClick={() => onSelect(p.id)}
                  sx={{
                    borderRadius: '20px',
                    border: '1px solid',
                    borderColor: isSelected ? 'rgba(59, 130, 246, 0.5)' : 'rgba(255, 255, 255, 0.4)',
                    bgcolor: isSelected ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.3)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: isSelected ? '0 8px 24px rgba(59, 130, 246, 0.15)' : 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    p: 2,
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 0.6)',
                      transform: 'translateY(-2px) scale(1.01)',
                      boxShadow: '0 10px 20px rgba(0, 0, 0, 0.05)',
                      borderColor: 'rgba(59, 130, 246, 0.3)',
                    },
                    '&.Mui-selected': {
                      bgcolor: 'rgba(255, 255, 255, 0.9)',
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 1)' },
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        background: isSelected
                          ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                          : 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
                        color: isSelected ? '#fff' : '#475569',
                        fontWeight: 700,
                        width: 48,
                        height: 48,
                        fontSize: '1rem',
                        boxShadow: isSelected ? '0 4px 12px rgba(59, 130, 246, 0.4)' : 'none',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {initials.toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                        {p.firstName} {p.lastName}
                      </Typography>
                    }
                    secondary={
                      <Stack spacing={0.5}>
                        {(() => {
                          const rel = getAMRPatientRelationshipLabel(p);
                          if (!rel) return null;
                          return (
                            <Typography component="div" variant="caption" sx={{
                              color: '#3b82f6',
                              fontWeight: 700,
                              bgcolor: 'rgba(59, 130, 246, 0.1)',
                              px: 1,
                              py: 0.25,
                              borderRadius: '6px',
                              width: 'fit-content',
                              fontSize: '0.7rem'
                            }}>
                              {rel}
                            </Typography>
                          );
                        })()}
                        <Typography component="div" variant="body2" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                          {p.email || 'No email'}
                        </Typography>
                      </Stack>
                    }
                  />
                  {isSelected && (
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#3b82f6',
                      boxShadow: '0 0 10px #3b82f6',
                      ml: 1
                    }} />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
          Select a patient to view timeline
        </Typography>
        <IconButton
          onClick={() => onSearch(searchTerm)}
          size="small"
          sx={{
            bgcolor: 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(4px)',
            border: '1px solid rgba(255, 255, 255, 0.6)',
            borderRadius: '12px',
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.8)',
              transform: 'rotate(180deg)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }
          }}
        >
          <RefreshIcon fontSize="small" sx={{ color: '#64748b' }} />
        </IconButton>
      </Box>
    </Paper>
  );
}



