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
        gap: 3,
        borderRadius: '32px',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        background: 'rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.05)',
      }}
    >
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
          Patients
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 500 }}>
          {loading ? 'Loading...' : `${patients.length} patient${patients.length === 1 ? '' : 's'}`}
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
              borderRadius: '20px',
              bgcolor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              border: '1px solid rgba(255,255,255,0.6)',
              transition: 'all 0.3s ease',
              '& fieldset': { border: 'none' },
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
      </Box>

      <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.4)' }} />

      <Box sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        mx: -1,
        px: 1,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : patients.length === 0 ? (
          <Box sx={{ py: 8, textAlign: 'center', color: '#94a3b8' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>No patients found</Typography>
            <Typography variant="body2">Try adjusting your search filters.</Typography>
          </Box>
        ) : (
          <List sx={{
            flex: 1,
            overflowY: 'auto',
            pr: 0.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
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
                    borderRadius: '20px',
                    border: '1px solid',
                    borderColor: isSelected ? 'rgba(59, 130, 246, 0.5)' : 'rgba(255, 255, 255, 0.4)',
                    bgcolor: isSelected ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.3)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: isSelected ? '0 8px 24px rgba(59, 130, 246, 0.15)' : 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    p: 2,
                    alignItems: 'flex-start',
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
                      {initialsFromName(patient.first_name, patient.last_name)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                        {getPatientDisplayName(patient)}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {patient.email ? (
                          <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                            {patient.email}
                          </Typography>
                        ) : null}
                        {(() => {
                          const relationshipLabel = getPatientRelationshipLabel(patient);
                          if (!relationshipLabel) return null;

                          return (
                            <Typography variant="caption" sx={{
                              color: '#3b82f6',
                              fontWeight: 700,
                              bgcolor: 'rgba(59, 130, 246, 0.1)',
                              px: 1,
                              py: 0.25,
                              borderRadius: '6px',
                              width: 'fit-content',
                              fontSize: '0.7rem'
                            }}>
                              {relationshipLabel}
                            </Typography>
                          );
                        })()}
                        {patient.relationship_to_user && patient.relationship_to_user !== 'SELF' && patient.primary_email ? (
                          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                            Primary: {patient.primary_email}
                          </Typography>
                        ) : null}
                      </Box>
                    }
                  />
                  {isSelected && (
                    <Box sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: '#3b82f6',
                      boxShadow: '0 0 10px #3b82f6',
                      ml: 1,
                      mt: 1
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
