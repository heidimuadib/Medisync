import React, { useState, useEffect, useMemo } from 'react';
import { Autocomplete, TextField, CircularProgress, Box, Typography, Chip } from '@mui/material';
import api from '../../../services/api';
import debounce from 'lodash/debounce';

interface ICDCode {
  id: string;
  description: string;
  code: string;
}

interface Props {
  value: any[]; // Array of ICDCode objects
  onChange: (value: any[]) => void;
  label?: string;
  placeholder?: string;
}

export default function ICDAutocomplete({ value, onChange, label = "Diagnosis", placeholder = "Search disease or condition..." }: Props) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ICDCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const fetchICD = useMemo(() => debounce(async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/icd/search?q=${encodeURIComponent(trimmed)}&limit=15`);
      setOptions(data);
    } catch (err: any) {
      console.error('ICD Search error:', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  }, 300), []);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length >= 4) {
      fetchICD(trimmed);
    } else {
      setOptions([]);
    }
  }, [inputValue, fetchICD]);

  // Merge current values into options if they are not present, to ensure they can be rendered
  const combinedOptions = useMemo(() => {
    const existingIds = new Set(options.map(o => o.id));
    const merged = [...options];
    value.forEach(v => {
      if (v && v.id && !existingIds.has(v.id)) {
        merged.push(v);
        existingIds.add(v.id);
      }
    });
    return merged;
  }, [options, value]);

  return (
    <Autocomplete
      multiple
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      options={combinedOptions}
      loading={loading}
      loadingText={
        <Box sx={{ display: 'flex', alignItems: 'center', p: 1 }}>
          <CircularProgress size={20} sx={{ mr: 1.5 }} />
          <Typography variant="body2" color="text.secondary">Searching...</Typography>
        </Box>
      }
      noOptionsText={
        inputValue.trim().length > 0 && inputValue.trim().length < 4 
          ? "Please type at least 4 letters to search..." 
          : "No matches found"
      }
      getOptionLabel={(option) => `${option.description} (${option.code})`}
      isOptionEqualToValue={(option, val) => option.id === val.id}
      value={value}
      onChange={(_, newValue) => {
        onChange(newValue);
      }}
      onInputChange={(_, newInputValue) => {
        setInputValue(newInputValue);
      }}
      filterOptions={(x) => x} // Disable local filtering, handle in backend
      renderTags={(tagValue, getTagProps) =>
        tagValue.map((option, index) => (
          <Chip
            label={`${option.description} — ${option.code}`}
            {...getTagProps({ index })}
            size="small"
            sx={{
              bgcolor: '#eff6ff',
              color: '#1e40af',
              fontWeight: 600,
              borderRadius: '8px',
              border: '1px solid #dbeafe',
              '& .MuiChip-deleteIcon': { color: '#1e40af' }
            }}
          />
        ))
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={value.length === 0 ? placeholder : ''}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              bgcolor: '#f8fafc',
              '& fieldset': { borderColor: '#e2e8f0' },
              '&:hover fieldset': { borderColor: '#cbd5e1' },
              '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
            },
            '& .MuiInputLabel-root': { color: '#64748b' }
          }}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <React.Fragment>
                {loading ? <CircularProgress color="primary" size={20} /> : null}
                {params.InputProps.endAdornment}
              </React.Fragment>
            ),
          }}
        />
      )}
      renderOption={(props, option) => (
        <Box component="li" {...props} key={option.id} sx={{ borderBottom: '1px solid #f1f5f9' }}>
           <Box sx={{ py: 0.5 }}>
             <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155' }}>
               {option.description}
             </Typography>
             <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
               {option.code}
             </Typography>
           </Box>
        </Box>
      )}
    />
  );
}
