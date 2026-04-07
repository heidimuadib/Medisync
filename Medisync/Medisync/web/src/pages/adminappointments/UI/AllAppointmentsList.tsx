import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Chip,
  Avatar,
  IconButton,
  Divider,
  CircularProgress,
  Button,
  TextField,
  MenuItem,
} from '@mui/material';
import { AppointmentStatus } from '../../../types/appointment.types';
import { format } from 'date-fns';

interface AllAppointmentsListProps {
  appointments: any[];
  loading?: boolean;
  onAppointmentClick?: (appointment: any) => void;
  onEditAppointment?: (appointment: any) => void;
  onCancelAppointment?: (appointment: any) => void;
  onApproveAppointment?: (appointment: any) => void;
  isAdmin?: boolean;
  doctors?: any[];
  selectedDoctorId?: string | 'ALL';
  selectedStatus?: AppointmentStatus | 'ALL';
  selectedMonth?: string;
  selectedYear?: string;
  searchTerm?: string;
  availableMonths?: { key: string; label: string }[];
  availableYears?: string[];
  onChangeDoctor?: (id: string | 'ALL') => void;
  onChangeStatus?: (status: AppointmentStatus | 'ALL') => void;
  onChangeMonth?: (month: string) => void;
  onChangeYear?: (year: string) => void;
  onSearch?: (term: string) => void;
  onAddBooking?: () => void;
}

export default function AllAppointmentsList({
  appointments,
  loading = false,
  onAppointmentClick,
  onEditAppointment,
  onCancelAppointment,
  onApproveAppointment,
  isAdmin = false,
  doctors = [],
  selectedDoctorId = 'ALL',
  selectedStatus = 'ALL',
  selectedMonth = 'ALL',
  selectedYear = 'ALL',
  searchTerm = '',
  availableMonths = [],
  availableYears = [],
  onChangeDoctor,
  onChangeStatus,
  onChangeMonth,
  onChangeYear,
  onSearch,
  onAddBooking,
}: AllAppointmentsListProps) {
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  // Sort appointments by date (most recent first), then by priority
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      const dateA = new Date(a.appointmentDate);
      const dateB = new Date(b.appointmentDate);

      if (dateA.getTime() !== dateB.getTime()) {
        return dateB.getTime() - dateA.getTime();
      }

      if (a.queueNumber !== undefined && b.queueNumber !== undefined) {
        return a.queueNumber - b.queueNumber;
      }

      const createdA = new Date(a.createdAt || a.created_at || 0);
      const createdB = new Date(b.createdAt || b.created_at || 0);
      return createdB.getTime() - createdA.getTime();
    });
  }, [appointments]);

  const getStatusColor = (status: AppointmentStatus | string) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
      case AppointmentStatus.APPROVED:
        return 'success';
      case AppointmentStatus.COMPLETED:
        return 'info';
      case AppointmentStatus.CANCELLED:
        return 'warning';
      case AppointmentStatus.IN_PROGRESS:
        return 'secondary';
      case AppointmentStatus.PENDING:
        return 'warning';
      case AppointmentStatus.REJECTED:
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: AppointmentStatus | string) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED: return 'Scheduled';
      case AppointmentStatus.APPROVED: return 'Approved';
      case AppointmentStatus.COMPLETED: return 'Completed';
      case AppointmentStatus.CANCELLED: return 'Cancelled';
      case AppointmentStatus.IN_PROGRESS: return 'In Progress';
      case AppointmentStatus.PENDING: return 'Pending';
      case AppointmentStatus.REJECTED: return 'Rejected';
      default: return status;
    }
  };

  if (loading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading appointments...</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{
      p: 0,
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      borderRadius: '24px',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.5)',
      boxShadow: '0 20px 50px rgba(0,0,0,0.05)',
      overflow: 'hidden'
    }}>
      <Box sx={{
        p: 2,
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'rgba(255,255,255,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1.5
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b', fontSize: '1.1rem', whiteSpace: 'nowrap' }}>
              All Appointment Records
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, display: 'block', mt: -0.5 }}>
              Count: <strong>{sortedAppointments.length}</strong>
            </Typography>
          </Box>
        </Box>

        <Box sx={{ flex: 1 }} />

        {/* Integrated Filter Bar - Pushed to the Right */}
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            select
            size="small"
            label="Doctor"
            value={selectedDoctorId}
            onChange={(e) => onChangeDoctor?.(e.target.value)}
            sx={{ minWidth: 150, '& .MuiOutlinedInput-root': { borderRadius: '10px', height: 38, fontSize: '0.85rem' }, '& .MuiInputLabel-root': { fontSize: '0.85rem', transform: 'translate(14px, 9px) scale(1)' }, '& .MuiInputLabel-shrink': { transform: 'translate(14px, -6px) scale(0.75)' } }}
          >
            <MenuItem value="ALL">All Doctors</MenuItem>
            {doctors.map((d: any) => (
              <MenuItem key={d.id} value={d.id}>{d.first_name} {d.last_name}</MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Status"
            value={selectedStatus}
            onChange={(e) => onChangeStatus?.(e.target.value as AppointmentStatus | 'ALL')}
            sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: '10px', height: 38, fontSize: '0.85rem' }, '& .MuiInputLabel-root': { fontSize: '0.85rem', transform: 'translate(14px, 9px) scale(1)' }, '& .MuiInputLabel-shrink': { transform: 'translate(14px, -6px) scale(0.75)' } }}
          >
            <MenuItem value="ALL">All Statuses</MenuItem>
            <MenuItem value={AppointmentStatus.PENDING}>Pending</MenuItem>
            <MenuItem value={AppointmentStatus.APPROVED}>Approved</MenuItem>
            <MenuItem value={AppointmentStatus.COMPLETED}>Completed</MenuItem>
            <MenuItem value={AppointmentStatus.CANCELLED}>Cancelled</MenuItem>
          </TextField>

          <TextField
            select
            size="small"
            label="Month"
            value={selectedMonth}
            onChange={(e) => onChangeMonth?.(e.target.value)}
            sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: '10px', height: 38, fontSize: '0.85rem' }, '& .MuiInputLabel-root': { fontSize: '0.85rem', transform: 'translate(14px, 9px) scale(1)' }, '& .MuiInputLabel-shrink': { transform: 'translate(14px, -6px) scale(0.75)' } }}
          >
            <MenuItem value="ALL">All Months</MenuItem>
            {availableMonths.map((m) => (
              <MenuItem key={m.key} value={m.key}>{m.label}</MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Year"
            value={selectedYear}
            onChange={(e) => onChangeYear?.(e.target.value)}
            sx={{ minWidth: 100, '& .MuiOutlinedInput-root': { borderRadius: '10px', height: 38, fontSize: '0.85rem' }, '& .MuiInputLabel-root': { fontSize: '0.85rem', transform: 'translate(14px, 9px) scale(1)' }, '& .MuiInputLabel-shrink': { transform: 'translate(14px, -6px) scale(0.75)' } }}
          >
            <MenuItem value="ALL">All Years</MenuItem>
            {availableYears.map((y) => (
              <MenuItem key={y} value={y}>{y}</MenuItem>
            ))}
          </TextField>

          <DebouncedSearch 
            value={searchTerm} 
            onChange={(v) => onSearch?.(v)} 
            placeholder="Search records..." 
          />

          {!isAdmin && (
            <Button
              variant="contained"
              size="small"
              onClick={onAddBooking}
              sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, height: 38, px: 2, ml: 1 }}
            >
              + Add Booking
            </Button>
          )}
        </Box>
      </Box>

      {/* Appointments List - Optimized with Pagination */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        minHeight: 0,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        p: 3
      }}>
        {sortedAppointments.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography sx={{ color: '#94a3b8', fontWeight: 600 }}>No appointments found matching your filters.</Typography>
          </Box>
        ) : (
          <Box>
            <List sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {sortedAppointments.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((appt) => (
                <ListItem
                  key={appt.id}
                  disablePadding
                  sx={{
                    borderRadius: '20px',
                    bgcolor: 'rgba(255, 255, 255, 0.4)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.5)',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 0.8)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.04)',
                      borderColor: '#3b82f640'
                    }
                  }}
                >
                  <ListItemButton
                    onClick={() => onAppointmentClick?.(appt)}
                    sx={{ p: 2.5, borderRadius: '20px' }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', gap: 2.5 }}>
                      <Avatar
                        sx={{
                          width: 58,
                          height: 58,
                          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                          color: '#2563eb',
                          fontWeight: 800,
                          fontSize: '1.3rem',
                          border: '2px solid #fff',
                          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.1)'
                        }}
                      >
                        {appt.patient?.firstName?.[0] || appt.patient_name?.[0] || 'P'}
                      </Avatar>

                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', mb: 0.2, fontSize: '1.05rem' }}>
                          {appt.patient ? `${appt.patient.firstName} ${appt.patient.lastName}` : appt.patient_name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Dr. {appt.doctor ? `${appt.doctor.firstName} ${appt.doctor.lastName}` : appt.doctor_name || appt.doctor_user?.first_name || 'Unassigned'}
                          </Typography>
                          <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: '#cbd5e1' }} />
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>
                            {appt.reasonForVisit || 'Regular Consultation'}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ textAlign: 'right' }}>
                        <Chip
                          label={getStatusLabel(appt.status)}
                          size="small"
                          color={getStatusColor(appt.status) as any}
                          sx={{
                            fontWeight: 800,
                            fontSize: '0.68rem',
                            textTransform: 'uppercase',
                            borderRadius: '10px',
                            height: 26,
                            px: 1,
                            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                            bgcolor: (theme) => {
                              const color = getStatusColor(appt.status);
                              if (color === 'success') return '#d1fae5';
                              if (color === 'warning') return '#fef3c7';
                              if (color === 'error') return '#fee2e2';
                              if (color === 'info') return '#dbeafe';
                              return '#f1f5f9';
                            },
                            color: (theme) => {
                              const color = getStatusColor(appt.status);
                              if (color === 'success') return '#065f46';
                              if (color === 'warning') return '#92400e';
                              if (color === 'error') return '#991b1b';
                              if (color === 'info') return '#1e40af';
                              return '#475569';
                            }
                          }}
                        />
                        <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.8 }}>
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1e293b', lineHeight: 1 }}>
                              {format(new Date(appt.appointmentDate), 'MMM d, yyyy')}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
                              {format(new Date(appt.appointmentDate), 'EEEE')}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>

            {/* Premium Pagination Control */}
            <Box sx={{
              mt: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: '16px',
              bgcolor: 'rgba(0,0,0,0.02)',
              border: '1px solid rgba(0,0,0,0.04)'
            }}>
              <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
                Showing <strong>{page * rowsPerPage + 1}</strong> to <strong>{Math.min((page + 1) * rowsPerPage, sortedAppointments.length)}</strong> of <strong>{sortedAppointments.length}</strong> results
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  disabled={page === 0}
                  onClick={() => setPage(p => p - 1)}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  Previous
                </Button>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  {Array.from({ length: Math.min(5, Math.ceil(sortedAppointments.length / rowsPerPage)) }).map((_, i) => (
                    <IconButton
                      key={i}
                      size="small"
                      onClick={() => setPage(i)}
                      sx={{
                        width: 32,
                        height: 32,
                        fontSize: '0.8rem',
                        fontWeight: 800,
                        bgcolor: page === i ? '#3b82f6' : 'transparent',
                        color: page === i ? '#fff' : '#64748b',
                        '&:hover': { bgcolor: page === i ? '#2563eb' : 'rgba(0,0,0,0.05)' }
                      }}
                    >
                      {i + 1}
                    </IconButton>
                  ))}
                </Box>
                <Button
                  size="small"
                  disabled={page >= Math.ceil(sortedAppointments.length / rowsPerPage) - 1}
                  onClick={() => setPage(p => p + 1)}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  Next
                </Button>
              </Box>
            </Box>
          </Box>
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
