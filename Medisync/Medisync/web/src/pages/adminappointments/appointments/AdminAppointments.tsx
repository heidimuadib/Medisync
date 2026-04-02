import React, { useState, useMemo } from 'react';
import { Container, Grid, Box, Typography, Tabs, Tab, Paper, Snackbar, Alert } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminAppointments } from '../logic/useAdminAppointments';
import FiltersBar from '../UI/FiltersBar';
import ManualBookingDrawer from '../../adminsharedqueueingandappointment/components/SharedManualDrawer';
import AppointmentCalendar from '../UI/AppointmentCalendar';
import AppointmentList from '../UI/AppointmentList';
import AllAppointmentsList from '../UI/AllAppointmentsList';
import AppointmentDetailsModal from '../UI/AppointmentDetailsModal';
import { 
  PendingActions as PendingIcon,
  EventAvailable as ApprovedIcon,
  AssignmentTurnedIn as CompletedIcon,
  EventBusy as CancelledIcon
} from '@mui/icons-material';
import { format } from 'date-fns';
import { useAuth } from '../../../context/AuthContext';

export default function AdminAppointments() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const {
    doctors,
    appointments,
    loadingDoctors,
    loadingAppointments,
    selectedDoctorId,
    selectedDate,
    selectedStatus,
    searchTerm,
    isBookingOpen,
    setSearchTerm,
    setIsBookingOpen,
    handleChangeDate,
    handleChangeDoctor,
    handleChangeStatus
  } = useAdminAppointments();

  const [selectedAppointment, setSelectedAppointment] = useState<any | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState<Date>(selectedDate);
  const [viewTab, setViewTab] = useState(0); // 0: Calendar, 1: All Appointments
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [toast, setToast] = useState<string | null>(null);


  // Get available months and years from appointments
  const availableMonthsYears = useMemo(() => {
    const monthsSet = new Set<string>();
    const yearsSet = new Set<string>();

    appointments.forEach((appt: any) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return;

      const date = new Date(apptDate);
      if (isNaN(date.getTime())) return;

      const monthKey = format(date, 'yyyy-MM');
      const monthLabel = format(date, 'MMMM yyyy');
      const year = format(date, 'yyyy');

      monthsSet.add(`${monthKey}|${monthLabel}`);
      yearsSet.add(year);
    });

    const months = Array.from(monthsSet)
      .map(item => {
        const [key, label] = item.split('|');
        return { key, label };
      })
      .sort((a, b) => a.key.localeCompare(b.key));

    const years = Array.from(yearsSet).sort((a, b) => b.localeCompare(a)); // Most recent first

    return { months, years };
  }, [appointments]);

  // Filter appointments for All Appointments and Summary views (search, month/year, status)
  const allFilteredAppointments = useMemo(() => {
    let filtered = [...appointments];

    // Filter by month/year
    if (selectedMonth !== 'ALL') {
      filtered = filtered.filter((appt) => {
        const apptDate = appt.appointmentDate || appt.start_time || appt.date;
        if (!apptDate) return false;
        const date = new Date(apptDate);
        if (isNaN(date.getTime())) return false;
        const monthKey = format(date, 'yyyy-MM');
        return monthKey === selectedMonth;
      });
    } else if (selectedYear !== 'ALL') {
      filtered = filtered.filter((appt) => {
        const apptDate = appt.appointmentDate || appt.start_time || appt.date;
        if (!apptDate) return false;
        const date = new Date(apptDate);
        if (isNaN(date.getTime())) return false;
        const year = format(date, 'yyyy');
        return year === selectedYear;
      });
    }

    // Filter by status
    if (selectedStatus !== 'ALL') {
      filtered = filtered.filter((appt) => {
        return (appt.status || 'SCHEDULED') === selectedStatus;
      });
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((appt: any) => {
        const doctorName = appt.doctor
          ? `${appt.doctor.firstName || appt.doctor.first_name || ''} ${appt.doctor.lastName || appt.doctor.last_name || ''}`
          : appt.doctor_name || '';
        const patientName = appt.patient
          ? `${appt.patient.firstName || appt.patient.first_name || ''} ${appt.patient.lastName || appt.patient.last_name || ''}`
          : appt.patient_name || '';

        return (
          doctorName.toLowerCase().includes(term) ||
          patientName.toLowerCase().includes(term) ||
          appt.reasonForVisit?.toLowerCase().includes(term) ||
          appt.status?.toLowerCase().includes(term)
        );
      });
    }

    return filtered;
  }, [appointments, searchTerm, selectedMonth, selectedYear, selectedStatus]);

  // Filter appointments for calendar view (current month only + search term)
  const calendarFilteredAppointments = useMemo(() => {
    const currentMonth = calendarDate.getMonth();
    const currentYear = calendarDate.getFullYear();
    let filtered = appointments.filter((appt: any) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return false;
      const date = new Date(apptDate);
      if (isNaN(date.getTime())) return false;
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    // Apply search term filter
    if (!searchTerm) return filtered;

    const term = searchTerm.toLowerCase();
    return filtered.filter((appt: any) => {
      const doctorName = appt.doctor
        ? `${appt.doctor.firstName || appt.doctor.first_name || ''} ${appt.doctor.lastName || appt.doctor.last_name || ''}`
        : appt.doctor_name || '';
      const patientName = appt.patient
        ? `${appt.patient.firstName || appt.patient.first_name || ''} ${appt.patient.lastName || appt.patient.last_name || ''}`
        : appt.patient_name || '';

      return (
        doctorName.toLowerCase().includes(term) ||
        patientName.toLowerCase().includes(term) ||
        appt.reasonForVisit?.toLowerCase().includes(term) ||
        appt.status?.toLowerCase().includes(term)
      );
    });
  }, [appointments, searchTerm, calendarDate]);

  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    appointments.forEach((appt: any) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return;
      const date = new Date(apptDate);
      if (!isNaN(date.getTime())) yearsSet.add(format(date, 'yyyy'));
    });
    return Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  }, [appointments]);

  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    appointments.forEach((appt: any) => {
      const apptDate = appt.appointmentDate || appt.start_time || appt.date;
      if (!apptDate) return;
      const date = new Date(apptDate);
      if (!isNaN(date.getTime())) {
        const key = format(date, 'yyyy-MM');
        const label = format(date, 'MMMM yyyy');
        monthsSet.add(`${key}|${label}`);
      }
    });
    return Array.from(monthsSet).map(m => {
      const [key, label] = m.split('|');
      return { key, label };
    }).sort((a, b) => a.key.localeCompare(b.key));
  }, [appointments]);

  const appointmentStatsLocal = useMemo(() => {
    const pending = allFilteredAppointments.filter((a: any) => a.status === 'PENDING').length;
    const approved = allFilteredAppointments.filter((a: any) => a.status === 'APPROVED' || a.status === 'SCHEDULED' || a.status === 'CONFIRMED').length;
    const completed = allFilteredAppointments.filter((a: any) => a.status === 'COMPLETED').length;
    const cancelled = allFilteredAppointments.filter((a: any) => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length;
    return { pending, approved, completed, cancelled };
  }, [allFilteredAppointments]);

  const handleCalendarDateSelect = (date: Date) => {
    handleChangeDate(date);
    setCalendarDate(date);
  };

  const handleCalendarEventSelect = (appointment: any) => {
    setSelectedAppointment(appointment);
    setIsDetailsModalOpen(true);
  };

  const handleAppointmentClick = (appointment: any) => {
    setSelectedAppointment(appointment);
    setIsDetailsModalOpen(true);
  };

  const handleCalendarNavigate = (date: Date) => {
    setCalendarDate(date);
    handleChangeDate(date);
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-appt-appointments'] });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', position: 'relative', background: '#f0f4f8' }}>
      {/* Futuristic Animated Background */}
      <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        <Box sx={{
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 20s infinite ease-in-out',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(14,165,233,0) 70%)',
          filter: 'blur(60px)',
          animation: 'float 25s infinite ease-in-out reverse',
        }} />
        <Box sx={{
          position: 'absolute',
          top: '40%',
          left: '40%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, rgba(139,92,246,0) 70%)',
          filter: 'blur(50px)',
          animation: 'pulse 15s infinite ease-in-out',
        }} />
      </Box>

      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(30px, 20px); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}
      </style>

      {/* Sticky Header - Filters and Tabs */}
      {/* Sticky Header - Filters and Tabs */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1100, bgcolor: 'rgba(248, 250, 252, 0.6)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.4)' }}>
        <Container maxWidth="xl" sx={{ py: 2.5 }}>
          {/* Unified Compact Command Console */}
          <Paper sx={{
            p: 3,
            borderRadius: '24px',
            bgcolor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(24px)',
            border: '1px solid rgba(255, 255, 255, 0.9)',
            boxShadow: '0 10px 40px rgba(0,0,0,0.03)',
            display: 'flex',
            flexDirection: 'column',
          }}>
            {/* 1. Header Section - Balanced Size */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h5" sx={{ 
                  fontWeight: 900, 
                  background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.02em',
                }}>
                  Appointment Management
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6', boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)', animation: 'pulse 2s infinite' }} />
                  Operational Control Center
                </Typography>
              </Box>

              {/* View Switcher */}
              <Box sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)', p: 0.5, borderRadius: '16px', display: 'flex' }}>
                <Tabs
                  value={viewTab}
                  onChange={(_, newValue) => setViewTab(newValue)}
                  sx={{
                    minHeight: 42,
                    '& .MuiTab-root': {
                      minHeight: 40,
                      fontWeight: 800,
                      textTransform: 'none',
                      fontSize: '0.9rem',
                      borderRadius: '12px',
                      px: 3,
                      minWidth: 'auto',
                      color: '#64748b',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&.Mui-selected': { 
                        color: '#ffffff', 
                        bgcolor: '#2563eb',
                        boxShadow: '0 4px 15px rgba(37, 99, 235, 0.3)' 
                      },
                      '&:hover:not(.Mui-selected)': {
                        bgcolor: 'rgba(0,0,0,0.04)'
                      }
                    },
                    '& .MuiTabs-indicator': { display: 'none' }
                  }}
                >
                  <Tab label="Calendar" />
                  <Tab label="Records" />
                </Tabs>
              </Box>
            </Box>

            {/* 2. Premium Statistics Row (Queueing Match Design) */}
            <Grid container spacing={2.5}>
              {[
                { 
                  label: 'Pending Requests', 
                  value: appointmentStatsLocal.pending, 
                  bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                  boxShadow: '0 8px 32px rgba(245, 158, 11, 0.4), 0 4px 16px rgba(245, 158, 11, 0.2)',
                  hoverShadow: '0 12px 40px rgba(245, 158, 11, 0.5), 0 6px 20px rgba(245, 158, 11, 0.3)',
                  icon: <PendingIcon sx={{ fontSize: 32 }} />
                },
                { 
                  label: 'Approved Appointments', 
                  value: appointmentStatsLocal.approved, 
                  bg: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 50%, #0369a1 100%)',
                  boxShadow: '0 8px 32px rgba(14, 165, 233, 0.4), 0 4px 16px rgba(14, 165, 233, 0.2)',
                  hoverShadow: '0 12px 40px rgba(14, 165, 233, 0.5), 0 6px 20px rgba(14, 165, 233, 0.3)',
                  icon: <ApprovedIcon sx={{ fontSize: 32 }} />
                },
                { 
                  label: 'Completed Visits', 
                  value: appointmentStatsLocal.completed, 
                  bg: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)',
                  boxShadow: '0 8px 32px rgba(16, 185, 129, 0.4), 0 4px 16px rgba(16, 185, 129, 0.2)',
                  hoverShadow: '0 12px 40px rgba(16, 185, 129, 0.5), 0 6px 20px rgba(16, 185, 129, 0.3)',
                  icon: <CompletedIcon sx={{ fontSize: 32 }} />
                },
                { 
                  label: 'No Shows / Cancelled', 
                  value: appointmentStatsLocal.cancelled, 
                  bg: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%)',
                  boxShadow: '0 8px 32px rgba(239, 68, 68, 0.4), 0 4px 16px rgba(239, 68, 68, 0.2)',
                  hoverShadow: '0 12px 40px rgba(239, 68, 68, 0.5), 0 6px 20px rgba(239, 68, 68, 0.3)',
                  icon: <CancelledIcon sx={{ fontSize: 32 }} />
                }
              ].map((stat, i) => (
                <Grid item xs={12} sm={6} md={3} key={i}>
                  <Paper
                    sx={{
                      p: 3,
                      borderRadius: 3,
                      background: stat.bg,
                      color: 'white',
                      boxShadow: stat.boxShadow,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s ease',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background:
                          'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, transparent 50%, rgba(255, 255, 255, 0.05) 100%)',
                        pointerEvents: 'none',
                      },
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: stat.hoverShadow,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        position: 'relative',
                        zIndex: 1,
                      }}
                    >
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{ opacity: 0.95, mb: 0.5, fontWeight: 600, fontSize: '0.875rem' }}
                        >
                          {stat.label}
                        </Typography>
                        <Typography
                          variant="h4"
                          sx={{
                            fontWeight: 900,
                            fontSize: '2.2rem',
                            letterSpacing: '-0.02em',
                            mt: 0.5
                          }}
                        >
                          {stat.value}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          bgcolor: 'rgba(255, 255, 255, 0.25)',
                          borderRadius: 2,
                          p: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backdropFilter: 'blur(10px)',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                        }}
                      >
                        {stat.icon}
                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Container>
      </Box>

      {/* Scrollable Content */}
      <Box sx={{
        flex: 1,
        overflow: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}>
        <Container maxWidth="xl" sx={{ py: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>

          {/* Tab Content */}
          {viewTab === 0 && (
            <Grid container spacing={2}>
              <Grid item xs={12} md={8}>
                <AppointmentCalendar
                  appointments={calendarFilteredAppointments}
                  selectedDate={calendarDate}
                  onDateSelect={handleCalendarDateSelect}
                  onEventSelect={handleCalendarEventSelect}
                  onNavigate={handleCalendarNavigate}
                  loading={loadingAppointments}
                  doctors={doctors}
                  selectedDoctorId={selectedDoctorId}
                  selectedStatus={selectedStatus}
                  searchTerm={searchTerm}
                  onDoctorChange={handleChangeDoctor}
                  onStatusChange={handleChangeStatus}
                  onSearchChange={setSearchTerm}
                  onAddBooking={() => setIsBookingOpen(true)}
                  onRefresh={handleRefresh}
                  isAdmin={isSuperadmin}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                  availableMonths={availableMonths}
                  availableYears={availableYears}
                  onMonthChange={(m) => { setSelectedMonth(m); setSelectedYear('ALL'); }}
                  onYearChange={(y) => { setSelectedYear(y); setSelectedMonth('ALL'); }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <AppointmentList
                  appointments={calendarFilteredAppointments}
                  selectedDate={selectedDate}
                  loading={loadingAppointments}
                  onAppointmentClick={handleAppointmentClick}
                  isAdmin={isSuperadmin}
                  onApproveAppointment={async (appt) => {
                    try {
                      await handleRefresh();
                      setSelectedAppointment(null);
                      setIsDetailsModalOpen(false);
                    } catch (err) {
                      console.error('Failed to approve appointment', err);
                    }
                  }}
                />
              </Grid>
            </Grid>
          )}

          {viewTab === 1 && (
            <AllAppointmentsList
              appointments={allFilteredAppointments}
              loading={loadingAppointments}
              onAppointmentClick={handleAppointmentClick}
              isAdmin={isSuperadmin}
              doctors={doctors}
              selectedDoctorId={selectedDoctorId}
              selectedStatus={selectedStatus}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              searchTerm={searchTerm}
              availableMonths={availableMonths}
              availableYears={availableYears}
              onChangeDoctor={handleChangeDoctor}
              onChangeStatus={handleChangeStatus}
              onChangeMonth={(m) => { setSelectedMonth(m); setSelectedYear('ALL'); }}
              onChangeYear={(y) => { setSelectedYear(y); setSelectedMonth('ALL'); }}
              onSearch={setSearchTerm}
              onAddBooking={() => setIsBookingOpen(true)}
              onApproveAppointment={async (appt) => {
                try {
                  await handleRefresh();
                  setSelectedAppointment(null);
                  setIsDetailsModalOpen(false);
                } catch (err) {
                  console.error('Failed to approve appointment', err);
                }
              }}
            />
          )}

          <ManualBookingDrawer
            open={isBookingOpen}
            onClose={() => setIsBookingOpen(false)}
            doctors={doctors}
            onSuccess={() => {
              handleRefresh();
              setToast('Appointment created successfully');
              setIsBookingOpen(false);
            }}
          />

          <Snackbar open={!!toast} autoHideDuration={2500} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
            <Alert onClose={() => setToast(null)} severity="success" variant="filled">
              {toast}
            </Alert>
          </Snackbar>

          <AppointmentDetailsModal
            open={isDetailsModalOpen}
            appointment={selectedAppointment}
            isAdmin={isSuperadmin}
            onClose={() => {
              setIsDetailsModalOpen(false);
              setSelectedAppointment(null);
            }}
            onUpdate={handleRefresh}
          />
        </Container>
      </Box>
    </Box>
  );
}


