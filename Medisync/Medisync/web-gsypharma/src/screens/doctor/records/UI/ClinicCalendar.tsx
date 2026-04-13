import React, { useState } from 'react';
import { Box, Typography, IconButton, Grid, Popover, TextField, Button } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

interface Props {
  value: string;
  onChange: (val: string) => void;
  isDark: boolean;
  label?: string;
  variant?: 'popover' | 'inline';
}

export const ClinicCalendar: React.FC<Props> = ({ value, onChange, isDark, label = "Date", variant = 'popover' }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);
  const [viewDate, setViewDate] = useState(new Date(value || new Date()));

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (variant === 'popover') setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const changeMonth = (offset: number) => {
    const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1);
    setViewDate(next);
  };

  const open = Boolean(anchorEl);
  const id = open ? 'clinic-calendar-popover' : undefined;

  // Calendar Logic
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = viewDate.toLocaleString('default', { month: 'long' });

  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const handleSelect = (day: number) => {
    const selected = new Date(year, month, day);
    const yyyy = selected.getFullYear();
    const mm = String(selected.getMonth() + 1).padStart(2, '0');
    const dd = String(selected.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    if (variant === 'popover') handleClose();
  };

  const isSelected = (day: number) => {
    if (!value) return false;
    const [vY, vM, vD] = value.split('-').map(Number);
    return vY === year && vM === month + 1 && vD === day;
  };

  const isToday = (day: number) => {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
  };

  const CalendarContent = () => (
    <Box>
      {/* Calendar Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="body2" sx={{ fontWeight: 900, fontFamily: 'Outfit' }}>
          {monthName} {year}
        </Typography>
        <Box>
          <IconButton size="small" onClick={() => changeMonth(-1)}>
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => changeMonth(1)}>
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Weekday Labels */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', mb: 1, textAlign: 'center' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
          <Typography key={idx} variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.65rem' }}>
            {day}
          </Typography>
        ))}
      </Box>

      {/* Days Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
        {days.map((day, idx) => (
          <Box key={idx}>
            {day ? (
              <Box
                onClick={() => handleSelect(day)}
                sx={{
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  borderRadius: 2,
                  fontSize: '0.8rem',
                  fontWeight: isSelected(day) ? 900 : 700,
                  transition: 'all 0.2s',
                  bgcolor: isSelected(day) 
                    ? 'primary.main' 
                    : isToday(day) ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                  color: isSelected(day) ? '#fff' : isToday(day) ? 'primary.main' : 'text.primary',
                  '&:hover': {
                    bgcolor: isSelected(day) ? 'primary.dark' : 'rgba(59, 130, 246, 0.05)'
                  }
                }}
              >
                {day}
              </Box>
            ) : (
              <Box sx={{ height: 36 }} />
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );

  if (variant === 'inline') {
    return (
      <Box sx={{ 
        p: 2, 
        borderRadius: 4, 
        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`
      }}>
        <CalendarContent />
      </Box>
    );
  }

  return (
    <Box>
      <Box onClick={handleClick}>
        <TextField
          fullWidth
          label={label}
          value={value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
          placeholder="Select a date..."
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: <CalendarMonthIcon sx={{ opacity: 0.5, fontSize: 20 }} />,
              sx: { cursor: 'pointer' }
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
              cursor: 'pointer'
            }
          }}
        />
      </Box>

      <Popover
        id={id}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'center',
        }}
        PaperProps={{
          sx: {
            mt: 1,
            p: 2,
            width: 320,
            borderRadius: 4,
            bgcolor: isDark ? '#1e293b' : '#ffffff',
            backgroundImage: 'none',
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`
          }
        }}
      >
        <CalendarContent />
      </Popover>
    </Box>
  );
};
