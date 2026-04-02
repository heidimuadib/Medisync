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
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        borderRadius: '32px',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
      }}
    >
      <Box>
        <Typography variant="overline" sx={{ fontWeight: 800, color: '#3b82f6', letterSpacing: '0.1em' }}>
          PATIENT DIRECTORY
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a', mt: 0.5 }}>
          Patients
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
          {loading ? 'Refreshing...' : `${patients.length} active records`}
        </Typography>

        <TextField
          placeholder="Search patients..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} />
              </InputAdornment>
            )
          }}
          sx={{
            mt: 2.5,
            width: '100%',
            '& .MuiOutlinedInput-root': {
              borderRadius: '16px',
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '& fieldset': { border: 'none' },
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.7)',
                transform: 'translateY(-1px)'
              },
              '&.Mui-focused': {
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.5)',
              },
            }
          }}
        />
      </Box>

      <Box sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        mx: -1,
        px: 1,
      }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress size={24} sx={{ color: '#3b82f6' }} />
          </Box>
        ) : patients.length === 0 ? (
          <Box sx={{ py: 8, textAlign: 'center', opacity: 0.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>No patients found</Typography>
          </Box>
        ) : (
          <List sx={{
            flex: 1,
            overflowY: 'auto',
            pr: 0.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            pt: 0,
            '&::-webkit-scrollbar': { display: 'none' },
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}>
            {patients.map((patient) => {
              const isSelected = selectedPatientId === patient.id;
              return (
                <ListItemButton
                  key={patient.id}
                  selected={isSelected}
                  onClick={() => onSelect(patient.id)}
                  sx={{
                    borderRadius: '24px',
                    border: '1px solid',
                    borderColor: isSelected ? '#3b82f620' : 'transparent',
                    bgcolor: isSelected ? '#fff' : 'transparent',
                    boxShadow: isSelected ? '0 10px 20px -5px rgba(59, 130, 246, 0.12)' : 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    p: 2,
                    alignItems: 'center',
                    gap: 2,
                    '&:hover': {
                      bgcolor: isSelected ? '#fff' : 'rgba(255, 255, 255, 0.4)',
                      transform: 'translateY(-2px) scale(1.01)',
                    },
                    '&.Mui-selected': {
                      bgcolor: '#fff',
                      '&:hover': { bgcolor: '#fff' },
                    },
                  }}
                >
                  <ListItemAvatar sx={{ minWidth: 0 }}>
                    <Avatar
                      sx={{
                        background: isSelected
                          ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                          : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                        color: isSelected ? '#fff' : '#64748b',
                        fontWeight: 900,
                        width: 52,
                        height: 52,
                        fontSize: '1rem',
                        boxShadow: isSelected ? '0 8px 16px -4px rgba(59, 130, 246, 0.5)' : 'none',
                        border: isSelected ? 'none' : '1px solid #e2e8f0',
                      }}
                    >
                      {initialsFromName(patient.first_name, patient.last_name)}
                    </Avatar>
                  </ListItemAvatar>
                  
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" sx={{ 
                        fontWeight: 800, 
                        color: isSelected ? '#1e293b' : '#334155',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {getPatientDisplayName(patient)}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ mt: 0.5 }}>
                        {(() => {
                          const relationshipLabel = getPatientRelationshipLabel(patient);
                          if (!relationshipLabel) {
                            return (
                              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
                                Primary Account
                              </Typography>
                            );
                          }

                          return (
                            <Typography variant="caption" sx={{
                              color: isSelected ? '#3b82f6' : '#64748b',
                              fontWeight: 800,
                              bgcolor: isSelected ? '#3b82f610' : '#f1f5f9',
                              px: 1,
                              py: 0.4,
                              borderRadius: '8px',
                              fontSize: '0.65rem',
                              textTransform: 'uppercase',
                              letterSpacing: '0.02em'
                            }}>
                              {relationshipLabel}
                            </Typography>
                          );
                        })()}
                      </Box>
                    }
                  />

                  {isSelected && (
                    <Box sx={{ 
                      width: 6, 
                      height: 24, 
                      borderRadius: '10px', 
                      bgcolor: '#3b82f6',
                      boxShadow: '0 0 12px #3b82f6',
                      ml: 'auto'
                    }} />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>
    </Paper>
  );
}
