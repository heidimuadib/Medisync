import React, { useRef } from 'react';
import {
  Box, Typography, TextField, Avatar, List, ListItemButton, Skeleton, Stack,
  InputAdornment, Divider, Select, MenuItem, FormControl, Badge
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CircleIcon from '@mui/icons-material/FiberManualRecord';
import { type VitalsPatient } from '../brain/useVitalsState';

interface Props {
  patients: VitalsPatient[];
  selectedId: string | null;
  onSelect: (patient: VitalsPatient) => void;
  search: string;
  onSearchChange: (v: string) => void;
  loading: boolean;
  isDark: boolean;
}

const STATUS_COLORS = {
  needs_vitals: '#f59e0b',
  updated: '#10b981',
  waiting: '#94a3b8',
};
const STATUS_LABELS = {
  needs_vitals: 'Needs Vitals',
  updated: 'Updated',
  waiting: 'Waiting',
};

const PatientItem: React.FC<{
  patient: VitalsPatient;
  isSelected: boolean;
  onSelect: (p: VitalsPatient) => void;
  isDark: boolean;
}> = React.memo(({ patient, isSelected, onSelect, isDark }) => (
  <ListItemButton
    onClick={() => onSelect(patient)}
    sx={{
      borderRadius: 3,
      mb: 0.5,
      px: 2, py: 1.5,
      transition: 'all 0.18s ease',
      bgcolor: isSelected
        ? isDark ? 'rgba(59,130,246,0.18)' : 'rgba(59,130,246,0.09)'
        : 'transparent',
      border: `1px solid ${isSelected
        ? isDark ? 'rgba(59,130,246,0.35)' : 'rgba(59,130,246,0.25)'
        : 'transparent'}`,
      '&:hover': {
        bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
        transform: 'translateX(3px)',
      },
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
      {/* Avatar */}
      <Badge
        overlap="circular"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        badgeContent={
          <Box sx={{
            width: 10, height: 10, borderRadius: '50%',
            bgcolor: STATUS_COLORS[patient.status],
            border: `2px solid ${isDark ? '#0f172a' : '#fff'}`,
          }} />
        }
      >
        <Avatar sx={{
          width: 40, height: 40, fontSize: '0.8rem', fontWeight: 800,
          bgcolor: isSelected ? 'primary.main' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
          color: isSelected ? '#fff' : 'text.primary',
          transition: 'all 0.2s',
        }}>
          {patient.avatarInitials}
        </Avatar>
      </Badge>

      {/* Info */}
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

      {/* Status dot + label */}
      <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
        <CircleIcon sx={{ fontSize: 8, color: STATUS_COLORS[patient.status], display: 'block', ml: 'auto', mb: 0.3 }} />
        <Typography variant="caption" sx={{ fontSize: '0.6rem', color: STATUS_COLORS[patient.status], fontWeight: 800 }}>
          {STATUS_LABELS[patient.status].split(' ')[0]}
        </Typography>
      </Box>
    </Box>
  </ListItemButton>
));

const ListSkeleton: React.FC = () => (
  <Stack spacing={1} sx={{ p: 1 }}>
    {[...Array(8)].map((_, i) => (
      <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5 }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="65%" height={16} />
          <Skeleton variant="text" width="40%" height={12} />
        </Box>
      </Box>
    ))}
  </Stack>
);

export const PatientListPanel: React.FC<Props> = React.memo(({
  patients, selectedId, onSelect, search, onSearchChange,
  filter, onFilterChange, loading, isDark
}) => {
  const listRef = useRef<HTMLDivElement>(null);


  return (
    <Box sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: isDark ? 'rgba(15,23,42,0.8)' : '#fff',
      borderRight: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'}`,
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
              bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.7)',
              borderRadius: 2,
              '& fieldset': { borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' },
            }
          }}
        />
      </Box>

      <Divider sx={{ borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />

      {/* List */}
      <Box
        ref={listRef}
        sx={{
          flex: 1, overflowY: 'auto', p: 1,
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            borderRadius: 10
          },
        }}
      >
        {loading && patients.length === 0 ? (
          <ListSkeleton />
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
                isDark={isDark}
              />
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
});

export default PatientListPanel;
