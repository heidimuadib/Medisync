import React, { useState, useMemo } from 'react';
import { Container, Grid, Box, Typography, Tabs, Tab, Paper, Snackbar, Alert } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminAppointments } from '../logic/useAdminAppointments';
import FiltersBar from '../UI/FiltersBar';
import ManualBookingDrawer from '../../adminsharedqueueingandappointment/components/SharedManualDrawer';
import AppointmentCalendar from '../UI/AppointmentCalendar';
import AppointmentList from '../UI/AppointmentList';
import AllAppointmentsList from '../UI/AllAppointmentsList';
import AppointmentsSummary from '../UI/AppointmentsSummary';
import AppointmentDetailsModal from '../UI/AppointmentDetailsModal';
import { format } from 'date-fns';

export default function AdminAppointments() {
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
  const [viewTab, setViewTab] = useState(0); // 0: Calendar, 1: All Appointments, 2: Summary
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
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Sticky Header - Filters and Tabs */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1100, bgcolor: 'background.default', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="xl" sx={{ py: 2 }}>
      <FiltersBar
        doctors={doctors}
        selectedDoctorId={selectedDoctorId}
            selectedStatus={selectedStatus}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
        searchTerm={searchTerm}
            viewTab={viewTab}
            availableMonths={availableMonthsYears.months}
            availableYears={availableMonthsYears.years}
        onChangeDoctor={handleChangeDoctor}
            onChangeStatus={handleChangeStatus}
            onChangeMonth={(month) => {
              setSelectedMonth(month);
              setSelectedYear('ALL'); // Reset year when month is selected
            }}
            onChangeYear={(year) => {
              setSelectedYear(year);
              setSelectedMonth('ALL'); // Reset month when year is selected
            }}
        onSearch={setSearchTerm}
        onAddBooking={() => setIsBookingOpen(true)}
            onRefresh={handleRefresh}
          />
          
          {/* View Tabs - Sticky with header */}
          <Paper sx={{ mt: 2, border: '1px solid #e2e8f0' }}>
            <Tabs
              value={viewTab}
              onChange={(_, newValue) => setViewTab(newValue)}
              indicatorColor="primary"
              textColor="primary"
            >
              <Tab label="Calendar View" />
              <Tab label="All Appointments" />
              <Tab label="Summary" />
            </Tabs>
          </Paper>
        </Container>
      </Box>

      {/* Scrollable Content */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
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
              />
        </Grid>
        <Grid item xs={12} md={4}>
              <AppointmentList
                appointments={calendarFilteredAppointments}
                selectedDate={selectedDate}
                loading={loadingAppointments}
                onAppointmentClick={handleAppointmentClick}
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

      {viewTab === 2 && (
        <AppointmentsSummary
          appointments={allFilteredAppointments}
          loading={loadingAppointments}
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


