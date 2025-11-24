import React from 'react';
import { Box, FormControl, Select, MenuItem } from '@mui/material';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
];
const years = [2022, 2023, 2024, 2025];

export default function MonthYearFilter({ month, year, onChange }: { month: any, year: any, onChange: (val: any) => void }) {
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
      <FormControl size="small">
        <Select
          value={month}
          onChange={e => onChange({ month: e.target.value, year })}
          sx={{
            bgcolor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(226, 232, 240, 0.8)',
            borderRadius: '12px',
            minWidth: 140,
            color: '#1e293b',
            fontWeight: 600,
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.8)',
              borderColor: '#3b82f6'
            },
            '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
            '& .MuiSelect-icon': { color: '#3b82f6' }
          }}
          MenuProps={{
            PaperProps: {
              sx: {
                borderRadius: '12px',
                mt: 1,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                border: '1px solid rgba(226, 232, 240, 0.8)'
              }
            }
          }}
        >
          {months.map((m, idx) => (
            <MenuItem
              key={m}
              value={idx}
              sx={{
                fontWeight: 500,
                borderRadius: '8px',
                mx: 1,
                my: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                  color: '#2563eb',
                  fontWeight: 600,
                  '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.15)' }
                },
                '&:hover': { bgcolor: 'rgba(241, 245, 249, 0.8)' }
              }}
            >
              {m}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl size="small">
        <Select
          value={year}
          onChange={e => onChange({ month, year: e.target.value })}
          sx={{
            bgcolor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(226, 232, 240, 0.8)',
            borderRadius: '12px',
            minWidth: 100,
            color: '#1e293b',
            fontWeight: 600,
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            transition: 'all 0.2s',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.8)',
              borderColor: '#3b82f6'
            },
            '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
            '& .MuiSelect-icon': { color: '#3b82f6' }
          }}
          MenuProps={{
            PaperProps: {
              sx: {
                borderRadius: '12px',
                mt: 1,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                border: '1px solid rgba(226, 232, 240, 0.8)'
              }
            }
          }}
        >
          {years.map(y => (
            <MenuItem
              key={y}
              value={y}
              sx={{
                fontWeight: 500,
                borderRadius: '8px',
                mx: 1,
                my: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'rgba(59, 130, 246, 0.1)',
                  color: '#2563eb',
                  fontWeight: 600,
                  '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.15)' }
                },
                '&:hover': { bgcolor: 'rgba(241, 245, 249, 0.8)' }
              }}
            >
              {y}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
