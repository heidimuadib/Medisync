import React, { useState } from 'react';
import { Box, Typography, TextField, List, ListItem, ListItemButton, ListItemAvatar, Avatar, ListItemText, InputAdornment, Divider, Chip, CircularProgress } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { type PatientRecord } from '../brain/recordsTypes';
import { getPanelStyle, getInputStyle } from './glassStyles';

interface Props {
  patients: PatientRecord[];
  selectedId: string;
  onSelect: (id: string) => void;
  search: string;
  onSearchChange: (val: string) => void;
  isDark: boolean;
  loading?: boolean;
}

export const PatientSelector: React.FC<Props> = ({ patients, selectedId, onSelect, search, onSearchChange, isDark, loading }) => {
  const panelStyle = getPanelStyle(isDark);
  const inputStyle = getInputStyle(isDark);
  const [localSearch, setLocalSearch] = useState(search);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSearchChange(localSearch);
    }
  };

  return (
    <Box sx={{ ...panelStyle, height: '100%', p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, color: 'text.secondary', letterSpacing: 0.5 }}>
          PATIENT REPOSITORY
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Search... (Press Enter)"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          sx={inputStyle}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: loading ? (
                <InputAdornment position="end">
                  <CircularProgress size={16} />
                </InputAdornment>
              ) : null
            }
          }}
        />
      </Box>
      <Divider sx={{ borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
      <List sx={{ flex: 1, overflowY: 'auto', py: 0, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' } }}>
        {patients.map((p) => (
          <ListItem key={p.id} disablePadding>
            <ListItemButton 
              selected={selectedId === p.id}
              onClick={() => onSelect(p.id)}
              sx={{
                py: 1.5,
                borderLeft: selectedId === p.id ? '4px solid #3b82f6' : '4px solid transparent',
                bgcolor: selectedId === p.id ? (isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.05)') : 'transparent',
                '&.Mui-selected:hover': { bgcolor: isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.08)' }
              }}
            >
              <ListItemAvatar>
                <Avatar sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', color: 'primary.main', fontWeight: 700, fontSize: '0.8rem' }}>
                  {p.name.split(' ').map(n => n[0]).join('')}
                </Avatar>
              </ListItemAvatar>
              <Box sx={{ ml: 2, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>{p.name}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Chip label={p.id} size="small" sx={{ height: 16, fontSize: '0.65rem', fontWeight: 900, bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{p.gender}</Typography>
                </Box>
              </Box>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );
};
