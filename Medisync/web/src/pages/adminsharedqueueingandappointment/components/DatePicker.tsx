import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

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
  const isDob = variant === 'dob';
  const headerVariant = isDob ? 'caption' : 'subtitle2';
  const itemVariant = isDob ? 'caption' : 'body2';
  const padding = isDob ? 0.75 : 1;
  const maxHeight = isDob ? 120 : 150;
  const paperPadding = isDob ? 1.5 : 2;
  const gap = isDob ? 0.5 : 1;

  return (
    <Box sx={{ flex: 1 }}>
      {label && (
        <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
          {label}
        </Typography>
      )}
      <Paper sx={{ p: paperPadding, display: 'flex', gap, maxHeight: isDob ? 150 : 200 }}>
        {/* Year Column */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Typography variant={headerVariant} sx={{ textAlign: 'center', fontWeight: 'bold', mb: isDob ? 0.5 : 1 }}>
            Year
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            {availableYears.map((y: number) => (
              <Box
                key={y}
                onClick={() => onYearChange(y)}
                sx={{
                  p: padding,
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: year === y ? 'primary.light' : 'transparent',
                  color: year === y ? 'primary.main' : 'text.primary',
                  '&:hover': { backgroundColor: year === y ? 'primary.light' : 'action.hover' },
                }}
              >
                <Typography variant={itemVariant}>{y}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Month Column */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Typography variant={headerVariant} sx={{ textAlign: 'center', fontWeight: 'bold', mb: isDob ? 0.5 : 1 }}>
            Month
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            {availableMonths.map((m: number) => (
              <Box
                key={m}
                onClick={() => onMonthChange(m)}
                sx={{
                  p: padding,
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: month === m ? 'primary.light' : 'transparent',
                  color: month === m ? 'primary.main' : 'text.primary',
                  '&:hover': { backgroundColor: month === m ? 'primary.light' : 'action.hover' },
                }}
              >
                <Typography variant={itemVariant}>
                  {new Date(2000, m - 1, 1).toLocaleDateString('en-US', { month: 'short' })}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Day Column */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Typography variant={headerVariant} sx={{ textAlign: 'center', fontWeight: 'bold', mb: isDob ? 0.5 : 1 }}>
            Day
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            {availableDays.map((d: number) => (
              <Box
                key={d}
                onClick={() => onDayChange(d)}
                sx={{
                  p: padding,
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: day === d ? 'primary.light' : 'transparent',
                  color: day === d ? 'primary.main' : 'text.primary',
                  '&:hover': { backgroundColor: day === d ? 'primary.light' : 'action.hover' },
                }}
              >
                <Typography variant={itemVariant}>{d}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

