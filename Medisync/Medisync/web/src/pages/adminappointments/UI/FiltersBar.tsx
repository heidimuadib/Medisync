import React from 'react';
import { Box, TextField, MenuItem, Paper, Button } from '@mui/material';
import { AdminDoctorSummary } from '../logic/useAdminAppointments';
import { AppointmentStatus } from '../../../types/appointment.types';

interface FiltersBarProps {
  doctors: AdminDoctorSummary[];
  selectedDoctorId: string | 'ALL';
  selectedStatus: AppointmentStatus | 'ALL';
  selectedMonth: string;
  selectedYear: string;
  searchTerm: string;
  viewTab: number;
  availableMonths: { key: string; label: string }[];
  availableYears: string[];
  onChangeDoctor: (id: string | 'ALL') => void;
  onChangeStatus: (status: AppointmentStatus | 'ALL') => void;
  onChangeMonth: (month: string) => void;
  onChangeYear: (year: string) => void;
  onSearch: (term: string) => void;
  onAddBooking: () => void;
  onRefresh?: () => void;
  isAdmin?: boolean;
}

export default function FiltersBar({
  doctors,
  selectedDoctorId,
  selectedStatus,
  selectedMonth,
  selectedYear,
  searchTerm,
  viewTab,
  availableMonths,
  availableYears,
  onChangeDoctor,
  onChangeStatus,
  onChangeMonth,
  onChangeYear,
  onSearch,
  onAddBooking,
  onRefresh,
  isAdmin = false,
}: FiltersBarProps) {
  // Show month/year filters only when on All Appointments tab (viewTab === 1)
  const showMonthYearFilters = viewTab === 1;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: '24px',
        bgcolor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 4px 6px rgba(0,0,0,0.02)',
        display: 'flex',
        gap: 2,
        flexWrap: 'wrap',
        alignItems: 'center'
      }}
    >
      <TextField
        select
        size="small"
        label="Doctor"
        value={selectedDoctorId}
        onChange={(e) => onChangeDoctor(e.target.value as any)}
        sx={{
          minWidth: 220,
          '& .MuiOutlinedInput-root': {
            borderRadius: '12px',
            bgcolor: 'rgba(255, 255, 255, 0.6)',
            '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.8)' },
            '&:hover fieldset': { borderColor: '#cbd5e1' },
            '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
          }
        }}
      >
        <MenuItem value="ALL">All Doctors</MenuItem>
        {doctors.map(d => (
          <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="Status"
        value={selectedStatus}
        onChange={(e) => onChangeStatus(e.target.value as AppointmentStatus | 'ALL')}
        sx={{
          minWidth: 180,
          '& .MuiOutlinedInput-root': {
            borderRadius: '12px',
            bgcolor: 'rgba(255, 255, 255, 0.6)',
            '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.8)' },
            '&:hover fieldset': { borderColor: '#cbd5e1' },
            '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
          }
        }}
      >
        <MenuItem value="ALL">All Statuses</MenuItem>
        <MenuItem value={AppointmentStatus.PENDING}>Pending</MenuItem>
        <MenuItem value={AppointmentStatus.APPROVED}>Approved</MenuItem>
        <MenuItem value={AppointmentStatus.SCHEDULED}>Scheduled</MenuItem>
        <MenuItem value={AppointmentStatus.COMPLETED}>Completed</MenuItem>
        <MenuItem value={AppointmentStatus.CANCELLED}>Cancelled</MenuItem>
        <MenuItem value={AppointmentStatus.IN_PROGRESS}>In Progress</MenuItem>
        <MenuItem value={AppointmentStatus.REJECTED}>Rejected</MenuItem>
        <MenuItem value={AppointmentStatus.NO_SHOW}>No Show</MenuItem>
      </TextField>

      {/* Month and Year filters - only show on All Appointments tab */}
      {showMonthYearFilters && (
        <>
          <TextField
            select
            size="small"
            label="Month"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(e.target.value)}
            SelectProps={{
              MenuProps: {
                PaperProps: {
                  sx: {
                    '& .MuiMenuItem-root.Mui-selected': {
                      backgroundColor: '#3b82f6 !important',
                      color: '#ffffff !important',
                      fontWeight: 700,
                    },
                    '& .MuiMenuItem-root.Mui-selected:hover': {
                      backgroundColor: '#2563eb !important',
                    }
                  }
                }
              }
            }}
            sx={{
              minWidth: 180,
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                bgcolor: 'rgba(255, 255, 255, 0.6)',
                '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.8)' },
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
              }
            }}
          >
            <MenuItem value="ALL">All Months</MenuItem>
            {availableMonths.map((month) => (
              <MenuItem key={month.key} value={month.key}>
                {month.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Year"
            value={selectedYear}
            onChange={(e) => onChangeYear(e.target.value)}
            disabled={selectedMonth !== 'ALL'}
            SelectProps={{
              MenuProps: {
                PaperProps: {
                  sx: {
                    '& .MuiMenuItem-root.Mui-selected': {
                      backgroundColor: '#3b82f6 !important',
                      color: '#ffffff !important',
                      fontWeight: 700,
                    },
                    '& .MuiMenuItem-root.Mui-selected:hover': {
                      backgroundColor: '#2563eb !important',
                    }
                  }
                }
              }
            }}
            sx={{
              minWidth: 150,
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                bgcolor: 'rgba(255, 255, 255, 0.6)',
                '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.8)' },
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
              }
            }}
          >
            <MenuItem value="ALL">All Years</MenuItem>
            {availableYears.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </TextField>
        </>
      )}

      <Box sx={{ flex: 1 }} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <DebouncedSearch 
          value={searchTerm} 
          onChange={onSearch} 
          placeholder="Search appointments..." 
        />
        {!isAdmin && (
          <Button
            variant="contained"
            onClick={onAddBooking}
            sx={{
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
              textTransform: 'none',
              fontWeight: 700,
              height: 40,
              px: 3,
              '&:hover': {
                boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
                transform: 'translateY(-1px)'
              }
            }}
          >
            Add Booking
          </Button>
        )}
      </Box>
    </Paper>
  );
}

// Internal Debounced Search Component that only searches on ENTER or EMPTY
function DebouncedSearch({ value, onChange, placeholder }: { value: string, onChange: (v: string) => void, placeholder: string }) {
  const [localValue, setLocalValue] = React.useState(value);

  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onChange(localValue);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalValue(val);
    // If user clears the input, reset search immediately
    if (val === '') {
      onChange('');
    }
  };

  return (
    <TextField
      size="small"
      placeholder={placeholder}
      value={localValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      sx={{
        minWidth: 240,
        '& .MuiOutlinedInput-root': {
          borderRadius: '12px',
          bgcolor: 'rgba(255, 255, 255, 0.6)',
          '& fieldset': { borderColor: 'rgba(226, 232, 240, 0.8)' },
          '&:hover fieldset': { borderColor: '#cbd5e1' },
          '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
        }
      }}
    />
  );
}


