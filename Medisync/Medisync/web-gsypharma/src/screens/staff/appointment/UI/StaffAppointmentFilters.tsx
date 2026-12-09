import React from 'react';
import { Box, Stack, TextField, MenuItem, InputAdornment, IconButton, Tooltip } from '@mui/material';
import { Search, LayoutGrid, CalendarDays } from 'lucide-react';
import { MONTH_NAMES, YEARS } from '../brain/appointmentTypes';

/**
 * Appointment filters — the same real controls as before (spec §4.17):
 * search, month select, year select, and the card/calendar view toggle.
 * Plain white box, no glass.
 */

interface Props {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  selectedYear: string;
  setSelectedYear: (y: string) => void;
  viewMode: 'cards' | 'calendar';
  setViewMode: (v: 'cards' | 'calendar') => void;
}

export const StaffAppointmentFilters: React.FC<Props> = ({
  searchQuery, setSearchQuery, selectedMonth, setSelectedMonth, selectedYear, setSelectedYear,
  viewMode, setViewMode
}) => {
  return (
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', boxShadow: 'none', p: 2, mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: 'center' }}>
        {/* Search */}
        <TextField
          size="small" fullWidth placeholder="Search patients or reasons..."
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment>,
            }
          }}
          sx={{ maxWidth: 300, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
        />

        <Box sx={{ flex: 1 }} />

        {/* Month Filter */}
        <TextField
          select
          size="small"
          label="Month"
          value={selectedMonth}
          onChange={e => setSelectedMonth(e.target.value)}
          sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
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
          sx={{ minWidth: 100, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
        >
          {YEARS.map(year => (
            <MenuItem key={year} value={year.toString()}>{year}</MenuItem>
          ))}
        </TextField>

        <Stack direction="row" sx={{
          bgcolor: '#f8fafc', borderRadius: '6px', p: 0.4,
          border: '1px solid #e2e8f0',
        }}>
          <Tooltip title="Card View">
            <IconButton size="small" onClick={() => setViewMode('cards')}
              aria-label="Card View"
              sx={{
                borderRadius: '6px', px: 1.5,
                bgcolor: viewMode === 'cards' ? 'rgba(59,130,246,0.1)' : 'transparent',
                color: viewMode === 'cards' ? 'primary.main' : 'text.secondary',
              }}>
              <LayoutGrid size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Calendar View">
            <IconButton size="small" onClick={() => setViewMode('calendar')}
              aria-label="Calendar View"
              sx={{
                borderRadius: '6px', px: 1.5,
                bgcolor: viewMode === 'calendar' ? 'rgba(59,130,246,0.1)' : 'transparent',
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
