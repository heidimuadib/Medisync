import React from 'react';
import { Box, Stack, TextField, MenuItem, InputAdornment, alpha, useTheme, IconButton, Tooltip } from '@mui/material';
import { Search, LayoutGrid, CalendarDays } from 'lucide-react';
import { MONTH_NAMES, YEARS } from '../brain/appointmentTypes';

interface Props {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  selectedYear: string;
  setSelectedYear: (y: string) => void;
  viewMode: 'cards' | 'calendar';
  setViewMode: (v: 'cards' | 'calendar') => void;
  glassCard: any;
  subtle: (o: number) => string;
}

export const StaffAppointmentFilters: React.FC<Props> = ({
  searchQuery, setSearchQuery, selectedMonth, setSelectedMonth, selectedYear, setSelectedYear,
  viewMode, setViewMode, glassCard, subtle
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ ...glassCard, p: 2, mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: 'center' }}>
        {/* Search */}
        <TextField
          size="small" fullWidth placeholder="Search patients or reasons..."
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: <InputAdornment position="start"><Search size={16} color={subtle(0.4)} /></InputAdornment>,
            }
          }}
          sx={{ maxWidth: 300, '& .MuiOutlinedInput-root': { borderRadius: 2.5, bgcolor: subtle(0.02) } }}
        />

        <Box sx={{ flex: 1 }} />

        {/* Month Filter */}
        <TextField
          select
          size="small"
          label="Month"
          value={selectedMonth}
          onChange={e => setSelectedMonth(e.target.value)}
          sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
        >
          <MenuItem value="ALL">All Months</MenuItem>
          {MONTH_NAMES.map((name, index) => (
            <MenuItem key={name} value={index.toString()}>{name}</MenuItem>
          ))}
        </TextField>

        {/* Year Filter */}
        <TextField
          select
          size="small"
          label="Year"
          value={selectedYear}
          onChange={e => setSelectedYear(e.target.value)}
          sx={{ minWidth: 100, '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
        >
          {YEARS.map(year => (
            <MenuItem key={year} value={year.toString()}>{year}</MenuItem>
          ))}
        </TextField>

        <Stack direction="row" sx={{
          bgcolor: subtle(0.03), borderRadius: 2.5, p: 0.4,
          border: `1px solid ${subtle(0.06)}`,
        }}>
          <Tooltip title="Card View">
            <IconButton size="small" onClick={() => setViewMode('cards')}
              sx={{
                borderRadius: 2.2, px: 1.5,
                bgcolor: viewMode === 'cards' ? (isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.1)') : 'transparent',
                color: viewMode === 'cards' ? 'primary.main' : 'text.secondary',
              }}>
              <LayoutGrid size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Calendar View">
            <IconButton size="small" onClick={() => setViewMode('calendar')}
              sx={{
                borderRadius: 2.2, px: 1.5,
                bgcolor: viewMode === 'calendar' ? (isDark ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.1)') : 'transparent',
                color: viewMode === 'calendar' ? 'primary.main' : 'text.secondary',
              }}>
              <CalendarDays size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Box>
  );
};
