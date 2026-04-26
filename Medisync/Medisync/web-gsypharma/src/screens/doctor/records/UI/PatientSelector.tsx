import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { Box, Typography, TextField, List, ListItem, ListItemButton, ListItemAvatar, Avatar, ListItemText, InputAdornment, Divider, CircularProgress, Skeleton, Stack, Popper, Paper, ClickAwayListener, Fade } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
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
 * PatientSelector — Auto-Suggest Optimized
 * 
 * Key features:
 * 1. Live auto-suggest dropdown as user types (no Enter required)
 * 2. Instant local filtering on already-loaded patients
 * 3. Async API search after 400ms debounce for queries >= 2 chars
 * 4. Dropdown closes on selection, blur, or Escape
 * 5. Full patient list still shown below the search
 */
export const PatientSelector: React.FC<Props> = React.memo(({ patients, selectedId, onSelect, search, onSearchChange, isDark, loading, onLoadMore, hasMore }) => {
  const panelStyle = getPanelStyle(isDark);
  const inputStyle = getInputStyle(isDark);
  const [localSearch, setLocalSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Instant local filter — no API call, filters from already-loaded patients
  const suggestions = useMemo(() => {
    if (!localSearch || localSearch.length < 1) return [];
    const q = localSearch.toLowerCase().trim();
    return patients.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.contact?.toLowerCase().includes(q)
    ).slice(0, 8); // Cap at 8 suggestions for performance
  }, [localSearch, patients]);

  // Debounced API search — only fires for queries the local list might not cover
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (localSearch.length >= 2) {
      setIsSearching(true);
      debounceRef.current = setTimeout(() => {
        onSearchChange(localSearch);
        setIsSearching(false);
      }, 400);
    } else if (localSearch.length === 0) {
      // Reset to full list when search is cleared
      onSearchChange('');
      setIsSearching(false);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [localSearch, onSearchChange]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalSearch(val);
    setShowSuggestions(val.length > 0);
  }, []);

  const handleSuggestionSelect = useCallback((id: string) => {
    onSelect(id);
    setShowSuggestions(false);
    // Don't clear search — keep showing filtered results
  }, [onSelect]);

  const handleFocus = useCallback(() => {
    if (localSearch.length > 0) {
      setShowSuggestions(true);
    }
  }, [localSearch]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowSuggestions(false);
      inputRef.current?.blur();
    }
    if (e.key === 'Enter' && suggestions.length > 0) {
      handleSuggestionSelect(suggestions[0].id);
    }
  }, [suggestions, handleSuggestionSelect]);

  const handleClickAway = useCallback(() => {
    setShowSuggestions(false);
  }, []);

  const handleClearSearch = useCallback(() => {
    setLocalSearch('');
    setShowSuggestions(false);
    onSearchChange('');
  }, [onSearchChange]);

  // Detect scroll-to-bottom for infinite loading
  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el || !onLoadMore || !hasMore) return;
    const threshold = 100;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < threshold) {
      onLoadMore();
    }
  }, [onLoadMore, hasMore]);

  const hasSuggestions = showSuggestions && suggestions.length > 0;

  return (
    <ClickAwayListener onClickAway={handleClickAway}>
      <Box sx={{ ...panelStyle, height: '100%', p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2 }} ref={anchorRef}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, color: 'text.secondary', letterSpacing: 0.5 }}>
            PATIENT REPOSITORY
          </Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="Search patients..."
            value={localSearch}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            inputRef={inputRef}
            autoComplete="off"
            sx={inputStyle}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    {isSearching || (loading && patients.length > 0) ? (
                      <CircularProgress size={16} sx={{ opacity: 0.5 }} />
                    ) : localSearch.length > 0 ? (
                      <Typography
                        variant="caption"
                        onClick={handleClearSearch}
                        sx={{
                          cursor: 'pointer',
                          color: 'text.secondary',
                          fontWeight: 700,
                          fontSize: '0.65rem',
                          '&:hover': { color: 'error.main' }
                        }}
                      >
                        ✕
                      </Typography>
                    ) : null}
                  </InputAdornment>
                )
              }
            }}
          />
        </Box>

        {/* Auto-suggest Dropdown */}
        <Popper
          open={hasSuggestions}
          anchorEl={anchorRef.current}
          placement="bottom-start"
          style={{ zIndex: 1400, width: anchorRef.current?.clientWidth || 260 }}
          transition
        >
          {({ TransitionProps }) => (
            <Fade {...TransitionProps} timeout={150}>
              <Paper sx={{
                mt: 0.5,
                borderRadius: 3,
                overflow: 'hidden',
                bgcolor: isDark ? 'rgba(15,23,42,0.98)' : 'rgba(255,255,255,0.98)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                boxShadow: isDark
                  ? '0 8px 32px rgba(0,0,0,0.5)'
                  : '0 8px 32px rgba(0,0,0,0.12)',
                maxHeight: 320,
                overflowY: 'auto',
                '&::-webkit-scrollbar': { width: 4 },
                '&::-webkit-scrollbar-thumb': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                  borderRadius: 10
                }
              }}>
                <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                  <Typography variant="caption" sx={{
                    fontWeight: 800,
                    color: 'text.secondary',
                    fontSize: '0.6rem',
                    letterSpacing: 1,
                    textTransform: 'uppercase'
                  }}>
                    {suggestions.length} match{suggestions.length !== 1 ? 'es' : ''} found
                  </Typography>
                </Box>
                <List dense sx={{ py: 0.5 }}>
                  {suggestions.map((p, idx) => (
                    <SuggestionItem
                      key={p.id}
                      patient={p}
                      isSelected={selectedId === p.id}
                      isFirst={idx === 0}
                      onSelect={handleSuggestionSelect}
                      isDark={isDark}
                      searchQuery={localSearch}
                    />
                  ))}
                </List>
              </Paper>
            </Fade>
          )}
        </Popper>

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
    </ClickAwayListener>
  );
});

PatientSelector.displayName = 'PatientSelector';

/**
 * Auto-suggest dropdown item — highlights matching text
 */
interface SuggestionItemProps {
  patient: PatientRecord;
  isSelected: boolean;
  isFirst: boolean;
  onSelect: (id: string) => void;
  isDark: boolean;
  searchQuery: string;
}

const SuggestionItem: React.FC<SuggestionItemProps> = React.memo(({ patient, isSelected, isFirst, onSelect, isDark, searchQuery }) => {
  const handleClick = useCallback(() => onSelect(patient.id), [onSelect, patient.id]);
  const initials = patient.name.split(' ').map(n => n[0]).join('').substring(0, 2);

  // Highlight matching text
  const highlightMatch = (text: string) => {
    if (!searchQuery) return text;
    const idx = text.toLowerCase().indexOf(searchQuery.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <Box component="span" sx={{
          color: 'primary.main',
          fontWeight: 900,
          bgcolor: isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.1)',
          borderRadius: 0.5,
          px: 0.3,
        }}>
          {text.slice(idx, idx + searchQuery.length)}
        </Box>
        {text.slice(idx + searchQuery.length)}
      </>
    );
  };

  return (
    <ListItem disablePadding>
      <ListItemButton
        onClick={handleClick}
        sx={{
          py: 1.2,
          px: 2,
          borderRadius: 2,
          mx: 0.5,
          transition: 'all 0.12s ease',
          bgcolor: isFirst
            ? (isDark ? 'rgba(59,130,246,0.08)' : 'rgba(59,130,246,0.04)')
            : 'transparent',
          borderLeft: isFirst ? '2px solid' : '2px solid transparent',
          borderColor: isFirst ? 'primary.main' : 'transparent',
          '&:hover': {
            bgcolor: isDark ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0.06)',
          }
        }}
      >
        <ListItemAvatar sx={{ minWidth: 40 }}>
          <Avatar sx={{
            width: 32,
            height: 32,
            bgcolor: isSelected ? 'primary.main' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'),
            color: isSelected ? '#fff' : 'primary.main',
            fontWeight: 900,
            fontSize: '0.65rem',
          }}>
            {initials}
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>
              {highlightMatch(patient.name)}
            </Typography>
          }
          secondary={
            <Typography variant="caption" sx={{ opacity: 0.5, fontSize: '0.6rem' }}>
              {patient.gender} • {patient.age > 0 ? `${patient.age}y` : '—'}
            </Typography>
          }
        />
        {isFirst && (
          <Typography variant="caption" sx={{
            fontSize: '0.55rem',
            color: 'primary.main',
            fontWeight: 800,
            opacity: 0.7,
            whiteSpace: 'nowrap'
          }}>
            ↵ Enter
          </Typography>
        )}
      </ListItemButton>
    </ListItem>
  );
});

SuggestionItem.displayName = 'SuggestionItem';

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
