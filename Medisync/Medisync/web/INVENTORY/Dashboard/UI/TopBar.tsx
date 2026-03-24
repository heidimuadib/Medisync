import React from 'react';
import { Box, IconButton, TextField, InputAdornment, Typography, Switch, Badge, Select, MenuItem } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsIcon from '@mui/icons-material/Notifications';

interface TopBarProps {
  month: number;
  year: number;
  onMonthChange: (m: number) => void;
  onYearChange: (y: number) => void;
}

export default function TopBar({ month, year, onMonthChange, onYearChange }: TopBarProps) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  return (
    <Box sx={{
      position: 'sticky',
      top: 0,
      zIndex: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      p: 2,
      borderRadius: 3,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 8px 32px rgba(59,130,246,0.25)',
    }}>
      <Typography sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a' }}>
        Inventory Dashboard
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Select
          value={month}
          onChange={(e) => onMonthChange(Number(e.target.value))}
          size="small"
          sx={{
            minWidth: 150,
            borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.5)',
            fontWeight: 600,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(0,0,0,0.1)' }
          }}
        >
          {months.map((m, idx) => (
            <MenuItem key={m} value={idx + 1}>{m}</MenuItem>
          ))}
        </Select>

        <Select
          value={year}
          onChange={(e) => onYearChange(Number(e.target.value))}
          size="small"
          sx={{
            minWidth: 120,
            borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.5)',
            fontWeight: 600,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(0,0,0,0.1)' }
          }}
        >
          {years.map(y => (
            <MenuItem key={y} value={y}>{y}</MenuItem>
          ))}
        </Select>
      </Box>
      {/* Removed Dark Mode and Notifications */}
    </Box>
  );
}


