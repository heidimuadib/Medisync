import React, { useState, useEffect, useCallback } from 'react';
import { 
  Box, 
  TextField, 
  Typography, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemText, 
  CircularProgress, 
  Paper, 
  Chip,
  IconButton,
  Button,
  InputAdornment
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import api from '../../../../api';
import { type ICDCode } from '../brain/recordsTypes';

// Simple debounce utility to avoid external dependency
function debounce(fn: Function, delay: number) {
  let timeoutId: any;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

interface Props {
  selectedCodes: ICDCode[];
  onSelect: (code: ICDCode) => void;
  onRemove: (code: string) => void;
  isDark: boolean;
}

export const ICD11Autocomplete: React.FC<Props> = ({ selectedCodes, onSelect, onRemove, isDark }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ICDCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const INITIAL_LIMIT = 8;
  const MORE_LIMIT = 15;

  const executeSearch = async (text: string, currentOffset: number = 0) => {
    const trimmedText = text.trim();
    if (trimmedText.length < 4) {
      if (trimmedText.length === 0) {
        setResults([]);
        setHasMore(false);
      }
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    try {
      if (currentOffset === 0) setLoading(true);
      else setLoadingMore(true);

      const limit = currentOffset === 0 ? INITIAL_LIMIT : MORE_LIMIT;
      const response = await api.get('/doctor/icd/search', {
        params: { q: trimmedText, limit, offset: currentOffset }
      });
      
      const data = response.data || [];
      
      if (currentOffset === 0) {
        setResults(data);
        setHasMore(data.length >= INITIAL_LIMIT);
      } else {
        setResults(prev => [...prev, ...data]);
        setHasMore(data.length >= MORE_LIMIT);
      }
    } catch (error) {
      console.error('Error searching ICD-11 codes:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const debouncedSearch = useCallback(
    debounce((text: string) => executeSearch(text, 0), 300),
    []
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setQuery(text);
    
    if (text.trim().length >= 4) {
      setShowResults(true);
      debouncedSearch(text);
    } else {
      setResults([]);
      setHasMore(false);
      setShowResults(text.trim().length > 0);
    }
  };

  const handleLoadMore = () => {
    if (loadingMore || !hasMore || loading) return;
    executeSearch(query, results.length);
  };

  const handleSelect = (code: ICDCode) => {
    if (!selectedCodes.find(c => c.code === code.code)) {
      onSelect(code);
    }
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      <TextField
        fullWidth
        size="small"
        placeholder="Search ICD-11 disease or condition... (min. 4 chars)"
        value={query}
        onChange={handleInputChange}
        onFocus={() => query.length >= 4 && setShowResults(true)}
        autoComplete="off"
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: 'primary.main', opacity: 0.7 }} />
              </InputAdornment>
            ),
            endAdornment: loading ? (
              <InputAdornment position="end">
                <CircularProgress size={16} color="inherit" />
              </InputAdornment>
            ) : null
          }
        }}
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: 3,
            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
            transition: 'all 0.2s',
            '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9' },
            '&.Mui-focused': { bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#fff' }
          }
        }}
      />

      {showResults && (
        <Paper
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            mt: 1,
            zIndex: 1000,
            maxHeight: 400,
            overflowY: 'auto',
            borderRadius: 3,
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            bgcolor: isDark ? '#1e293b' : '#fff'
          }}
        >
          {query.trim().length < 4 ? (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">Type at least 4 letters to search...</Typography>
            </Box>
          ) : results.length > 0 ? (
            <List sx={{ p: 0 }}>
              <Typography variant="caption" sx={{ px: 2, py: 1, display: 'block', bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', fontWeight: 800, borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                SUGGESTIONS (ICD-11)
              </Typography>
              {results.map((item, idx) => (
                <ListItemButton 
                  key={`${item.code}-${idx}`} 
                  onClick={() => handleSelect(item)}
                  sx={{ py: 1.5, borderBottom: '1px solid rgba(0,0,0,0.03)' }}
                >
                  <Box sx={{ flex: 1, ml: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, display: 'block' }}>{item.description}</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', display: 'block' }}>{item.code}</Typography>
                  </Box>
                </ListItemButton>
              ))}
              {hasMore && (
                <Button
                  fullWidth
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  startIcon={loadingMore ? <CircularProgress size={14} /> : <KeyboardArrowDownIcon />}
                  sx={{ py: 1, textTransform: 'none', fontWeight: 700 }}
                >
                  {loadingMore ? 'Loading...' : 'Show more results'}
                </Button>
              )}
            </List>
          ) : !loading && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">No matches found for "{query}"</Typography>
            </Box>
          )}
        </Paper>
      )}

      {/* Selected Chips */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
        {selectedCodes.length > 0 ? selectedCodes.map((item) => (
          <Chip 
            key={item.code} 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 800 }}>{item.code}</Typography>
                <Typography variant="caption" sx={{ fontWeight: 500 }}>{item.description}</Typography>
              </Box>
            }
            onDelete={() => onRemove(item.code)} 
            sx={{ 
              borderRadius: 2, 
              fontWeight: 700, 
              bgcolor: isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)', 
              color: 'primary.main',
              border: '1px solid currentColor',
              height: 'auto',
              py: 0.5,
              '& .MuiChip-label': { whiteSpace: 'normal', py: 0.5 }
            }} 
          />
        )) : (
          <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>None selected</Typography>
        )}
      </Box>
      
      {/* Click outside detection helper */}
      {showResults && (
        <Box 
          sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }} 
          onClick={() => setShowResults(false)}
        />
      )}
    </Box>
  );
};
