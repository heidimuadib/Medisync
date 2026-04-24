import React, { useState, useCallback, useRef } from 'react';
import { Box, Typography, TextField, List, ListItem, ListItemButton, ListItemAvatar, Avatar, ListItemText, InputAdornment, Divider, CircularProgress, Skeleton, Stack } from '@mui/material';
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
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const PatientSkeleton: React.FC = () => (
  <Stack spacing={1} sx={{ p: 1 }}>
    {[...Array(8)].map((_, i) => (
      <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5 }}>
        <Skeleton variant="circular" width={40} height={40} sx={{ opacity: 0.1 }} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="60%" sx={{ opacity: 0.1 }} />
          <Skeleton variant="text" width="40%" sx={{ opacity: 0.1 }} />
        </Box>
      </Box>
    ))}
  </Stack>
);

/**
 * PatientSelector — Performance-Optimized
 * 
 * - Wrapped in React.memo to skip re-renders when form/history/activeSession change
 * - Memoized event handlers 
 * - Stable style references from cached glassStyles
 */
export const PatientSelector: React.FC<Props> = React.memo(({ patients, selectedId, onSelect, search, onSearchChange, isDark, loading, onLoadMore, hasMore }) => {
  const panelStyle = getPanelStyle(isDark);
  const inputStyle = getInputStyle(isDark);
  const [localSearch, setLocalSearch] = useState(search);
  const listRef = useRef<HTMLUListElement>(null);

  // Detect scroll-to-bottom for infinite loading
  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el || !onLoadMore || !hasMore) return;
    const threshold = 100; // px from bottom
    if (el.scrollHeight - el.scrollTop - el.clientHeight < threshold) {
      onLoadMore();
    }
  }, [onLoadMore, hasMore]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSearchChange(localSearch);
    }
  }, [localSearch, onSearchChange]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearch(e.target.value);
  }, []);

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
          onChange={handleSearchChange}
          onKeyDown={handleKeyDown}
          sx={inputStyle}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: (loading && patients.length > 0) ? (
                <InputAdornment position="end">
                  <CircularProgress size={16} />
                </InputAdornment>
              ) : null
            }
          }}
        />
      </Box>
      <Divider sx={{ borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
      
      {loading && patients.length === 0 ? (
        <PatientSkeleton />
      ) : (
        <List 
          ref={listRef}
          onScroll={handleScroll}
          sx={{ 
            flex: 1, 
            overflowY: 'auto', 
            p: 1,
            gap: 1,
            display: 'flex',
            flexDirection: 'column',
            '&::-webkit-scrollbar': { width: 4 }, 
            '&::-webkit-scrollbar-thumb': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', borderRadius: 10 } 
          }}>
          {patients.map((p) => (
            <PatientListItem 
              key={p.id} 
              patient={p} 
              isSelected={selectedId === p.id} 
              onSelect={onSelect} 
              isDark={isDark} 
            />
          ))}
          {/* Infinite scroll loading indicator */}
          {hasMore && patients.length > 0 && (
            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={18} sx={{ opacity: 0.3 }} />
            </Box>
          )}
          {!hasMore && patients.length > 0 && (
            <Typography variant="caption" sx={{ textAlign: 'center', py: 1, color: 'text.secondary', opacity: 0.5, fontStyle: 'italic' }}>
              All patients loaded
            </Typography>
          )}
        </List>
      )}
    </Box>
  );
});

PatientSelector.displayName = 'PatientSelector';

/**
 * Extracted individual list item into its own memoized component.
 * Without this, changing `selectedId` would re-render ALL list items.
 * Now only the previously-selected and newly-selected items re-render.
 */
interface PatientListItemProps {
  patient: PatientRecord;
  isSelected: boolean;
  onSelect: (id: string) => void;
  isDark: boolean;
}

const PatientListItem: React.FC<PatientListItemProps> = React.memo(({ patient, isSelected, onSelect, isDark }) => {
  const handleClick = useCallback(() => onSelect(patient.id), [onSelect, patient.id]);
  const initials = patient.name.split(' ').map(n => n[0]).join('').substring(0, 2);

  return (
    <ListItem disablePadding sx={{ mb: 0.5 }}>
      <ListItemButton 
        selected={isSelected}
        onClick={handleClick}
        sx={{
          py: 1.5,
          px: 2,
          borderRadius: 3,
          transition: 'background-color 0.15s ease, border-color 0.15s ease',
          border: isSelected 
            ? `1px solid ${isDark ? 'rgba(59,130,246,0.5)' : '#3b82f6'}` 
            : `1px solid transparent`,
          bgcolor: isSelected 
            ? (isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.05)') 
            : 'transparent',
          '&.Mui-selected:hover': { 
            bgcolor: isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.08)' 
          },
          '&:hover': {
            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
          }
        }}
      >
        <ListItemAvatar>
          <Avatar sx={{ 
            bgcolor: isSelected ? 'primary.main' : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'), 
            color: isSelected ? '#fff' : 'primary.main',
            fontWeight: 900, 
            fontSize: '0.75rem',
            boxShadow: isSelected ? '0 4px 12px rgba(59,130,246,0.3)' : 'none',
          }}>
            {initials}
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Typography variant="body2" sx={{ fontWeight: 800 }}>
              {patient.name}
            </Typography>
          }
          secondary={
            <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, opacity: 0.6 }}>ID:</Typography>
              <Typography variant="caption" sx={{ fontWeight: 900, color: 'primary.main', fontSize: '0.65rem' }}>{patient.id.substring(0, 8)}...</Typography>
            </Box>
          }
        />
      </ListItemButton>
    </ListItem>
  );
});

PatientListItem.displayName = 'PatientListItem';
