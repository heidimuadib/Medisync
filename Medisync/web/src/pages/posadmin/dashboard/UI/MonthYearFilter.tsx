import React from 'react';
import { Box, FormControl, Select, MenuItem } from '@mui/material';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
];
const years = [2022, 2023, 2024, 2025];

export default function MonthYearFilter({ month, year, onChange }) {
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
      <FormControl size="small">
        <Select
          value={month}
          onChange={e => onChange({ month: e.target.value, year })}
          sx={{
            bgcolor: '#e0f2fe',
            border: '1px solid #0ea5e9',
            borderRadius: '8px',
            minWidth: 120,
            '& .MuiOutlinedInput-notchedOutline': {
              border: 'none'
            }
          }}
        >
          {months.map((m, idx) => (
            <MenuItem key={m} value={idx}>{m}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small">
        <Select
          value={year}
          onChange={e => onChange({ month, year: e.target.value })}
          sx={{
            bgcolor: 'white',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            minWidth: 80,
            '& .MuiOutlinedInput-notchedOutline': {
              border: 'none'
            }
          }}
        >
          {years.map(y => (
            <MenuItem key={y} value={y}>{y}</MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
