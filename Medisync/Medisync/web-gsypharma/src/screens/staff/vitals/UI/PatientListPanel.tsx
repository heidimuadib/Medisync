import React, { useRef } from 'react';
import {
  Box, Typography, TextField, Avatar, List, ListItemButton,
  InputAdornment, Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { type VitalsPatient } from '../brain/useVitalsState';

interface Props {
  patients: VitalsPatient[];
  selectedId: string | null;
  onSelect: (patient: VitalsPatient) => void;
  search: string;
  onSearchChange: (v: string) => void;
  loading: boolean;
}

const STATUS_LABELS = {
  needs_vitals: 'Needs Vitals',
  updated: 'Updated',
  waiting: 'Waiting',
};

/**
 * Patient list — a plain list (spec §4.18). Status is plain text, no
 * coloured dot. Loading is a plain line, not a skeleton pulse.
 */
const PatientItem: React.FC<{
  patient: VitalsPatient;
  isSelected: boolean;
  onSelect: (p: VitalsPatient) => void;
}> = React.memo(({ patient, isSelected, onSelect }) => (
  <ListItemButton
    onClick={() => onSelect(patient)}
    sx={{
      borderRadius: '6px',
      mb: 0.5,
      px: 2, py: 1.5,
      bgcolor: isSelected ? 'rgba(59,130,246,0.09)' : 'transparent',
      border: `1px solid ${isSelected ? 'rgba(59,130,246,0.25)' : 'transparent'}`,
      '&:hover': {
        bgcolor: isSelected ? 'rgba(59,130,246,0.09)' : '#f8fafc',
      },
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
      <Avatar sx={{
        width: 40, height: 40, fontSize: '0.8rem', fontWeight: 800,
        bgcolor: isSelected ? 'primary.main' : 'rgba(0,0,0,0.08)',
        color: isSelected ? '#fff' : 'text.primary',
      }}>
        {patient.avatarInitials}
      </Avatar>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{
          fontWeight: 700, lineHeight: 1.3,
          color: isSelected ? 'primary.main' : 'text.primary',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {patient.name}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          {patient.ticketNumber} · {patient.age}y {patient.gender[0]}
        </Typography>
      </Box>

      <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary', fontWeight: 700, flexShrink: 0 }}>
        {STATUS_LABELS[patient.status]}
      </Typography>
    </Box>
  </ListItemButton>
));

export const PatientListPanel: React.FC<Props> = React.memo(({
  patients, selectedId, onSelect, search, onSearchChange, loading
}) => {
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <Box sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: '#ffffff',
      borderRight: '1px solid rgba(0,0,0,0.07)',
    }}>
      {/* Panel Header */}
      <Box sx={{ p: 2.5, pb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, letterSpacing: 0.3 }}>
              Patients
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {patients.length} patients
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Search Bar */}
      <Box sx={{ px: 2, pb: 2 }}>
        <TextField
          fullWidth
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Name or ticket ID..."
          variant="outlined"
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: '#ffffff',
              borderRadius: '6px',
              '& fieldset': { borderColor: 'rgba(0,0,0,0.1)' },
            }
          }}
        />
      </Box>

      <Divider sx={{ borderColor: 'rgba(0,0,0,0.05)' }} />

      {/* List */}
      <Box
        ref={listRef}
        sx={{
          flex: 1, overflowY: 'auto', p: 1,
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: 'rgba(0,0,0,0.1)',
            borderRadius: 10
          },
        }}
      >
        {loading && patients.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'text.secondary', p: 2 }}>
            Loading patients…
          </Typography>
        ) : patients.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
              No patients found
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {patients.map(p => (
              <PatientItem
                key={p.id}
                patient={p}
                isSelected={selectedId === p.id}
                onSelect={onSelect}
              />
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
});

export default PatientListPanel;
