import React from 'react';
import { Box, Typography, Paper, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

interface DatePickerProps {
  year: number;
  month: number;
  day: number;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onDayChange: (day: number) => void;
  availableYears: number[];
  availableMonths: number[];
  availableDays: number[];
  label?: string;
  variant?: 'dob' | 'appointment';
}

const monthNames = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export default function DatePicker({
  year,
  month,
  day,
  onYearChange,
  onMonthChange,
  onDayChange,
  availableYears,
  availableMonths,
  availableDays,
  label,
  variant = 'dob',
}: DatePickerProps) {
  return (
    <Box sx={{ flex: 1 }}>
      {label && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <CalendarTodayIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {label}
          </Typography>
        </Box>
      )}
      <Paper 
        elevation={0}
        sx={{ 
          p: 2, 
          display: 'flex', 
          gap: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          backgroundColor: 'background.paper',
        }}
      >
        {/* Year Select */}
        <FormControl size="small" sx={{ flex: 1, minWidth: 100 }}>
          <InputLabel id="year-label">Year</InputLabel>
          <Select
            labelId="year-label"
            value={year}
            label="Year"
            onChange={(e) => onYearChange(Number(e.target.value))}
            sx={{
              borderRadius: 1.5,
            }}
          >
            {availableYears.map((y: number) => (
              <MenuItem key={y} value={y}>
                {y}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Month Select */}
        <FormControl size="small" sx={{ flex: 1, minWidth: 100 }}>
          <InputLabel id="month-label">Month</InputLabel>
          <Select
            labelId="month-label"
            value={month}
            label="Month"
            onChange={(e) => onMonthChange(Number(e.target.value))}
            sx={{
              borderRadius: 1.5,
            }}
          >
            {availableMonths.map((m: number) => (
              <MenuItem key={m} value={m}>
                {monthNames[m - 1]}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Day Select */}
        <FormControl size="small" sx={{ flex: 1, minWidth: 80 }}>
          <InputLabel id="day-label">Day</InputLabel>
          <Select
            labelId="day-label"
            value={day}
            label="Day"
            onChange={(e) => onDayChange(Number(e.target.value))}
            sx={{
              borderRadius: 1.5,
            }}
          >
            {availableDays.map((d: number) => (
              <MenuItem key={d} value={d}>
                {d}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Paper>
    </Box>
  );
}

