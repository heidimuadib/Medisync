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
}: FiltersBarProps) {
  // Show month/year filters only when on All Appointments tab (viewTab === 1)
  const showMonthYearFilters = viewTab === 1;

  return (
    <Paper sx={{ p: 2, border: '1px solid #e2e8f0', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
      <TextField select size="small" label="Doctor" value={selectedDoctorId} onChange={(e) => onChangeDoctor(e.target.value as any)} sx={{ minWidth: 220 }}>
        <MenuItem value="ALL">All Doctors</MenuItem>
        {doctors.map(d => (
          <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="Status" value={selectedStatus} onChange={(e) => onChangeStatus(e.target.value as AppointmentStatus | 'ALL')} sx={{ minWidth: 180 }}>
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
            sx={{ minWidth: 180 }}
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
            sx={{ minWidth: 150 }}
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
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mx: 'auto', justifyContent: 'center' }}>
        <TextField size="small" label="Search" value={searchTerm} onChange={(e) => onSearch(e.target.value)} sx={{ minWidth: 240 }} />
        {onRefresh && (
          <Button variant="outlined" onClick={onRefresh} size="small">
            Refresh
          </Button>
        )}
        <Button variant="contained" onClick={onAddBooking}>Add Booking</Button>
      </Box>
    </Paper>
  );
}


