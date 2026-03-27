import React, { useState, useEffect } from 'react';
import { Autocomplete, TextField, CircularProgress, Box, Typography } from '@mui/material';
import api from '../../../services/api';
import debounce from 'lodash/debounce';

interface ICDCode {
  id: string;
  title: string;
  code?: string;
}

interface Props {
  value: string[];
  onChange: (value: string[]) => void;
  label?: string;
}

export default function ICDAutocomplete({ value, onChange, label = "Diagnoses (ICD-11)" }: Props) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ICDCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const fetchICD = debounce(async (query: string) => {
    if (!query) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/doctor/icd/search?q=${encodeURIComponent(query)}`);
      setOptions(data);
    } catch (err) {
      console.error('ICD Search error:', err);
    } finally {
      setLoading(false);
    }
  }, 500);

  useEffect(() => {
    if (inputValue.length > 2) {
      fetchICD(inputValue);
    } else {
      setOptions([]);
    }
  }, [inputValue]);

  // Transform string array value to ICDCode array for Autocomplete
  const selectedOptions = options.filter(opt => value.includes(opt.id)) || [];

  return (
    <Autocomplete
      multiple
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      options={options}
      loading={loading}
      getOptionLabel={(option) => option.title}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      value={options.filter(opt => value.includes(opt.id))} // Rough approximation if options not loaded yet
      onChange={(_, newValue) => {
        onChange(newValue.map(item => item.id));
      }}
      onInputChange={(_, newInputValue) => {
        setInputValue(newInputValue);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              bgcolor: '#f8fafc',
            }
          }}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <React.Fragment>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </React.Fragment>
            ),
          }}
        />
      )}
      renderOption={(props, option) => (
        <Box component="li" {...props} key={option.id}>
           <Box>
             <Typography variant="body2" sx={{ fontWeight: 600 }}>
               {option.code} - {option.title}
             </Typography>
           </Box>
        </Box>
      )}
    />
  );
}
