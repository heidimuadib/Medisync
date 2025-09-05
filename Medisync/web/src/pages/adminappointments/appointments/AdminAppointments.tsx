import React from 'react';
import { Container, Grid, Button, Box } from '@mui/material';
import { useAdminAppointments } from '../logic/useAdminAppointments';
import FiltersBar from '../UI/FiltersBar';
import MasterCalendar from '../UI/MasterCalendar';
import AppointmentList from '../UI/AppointmentList';
import ReassignDialog from '../UI/ReassignDialog';
import ManualBookingDrawer from '../UI/ManualBookingDrawer';

export default function AdminAppointments() {
  const {
    doctors,
    appointments,
    loadingDoctors,
    loadingAppointments,
    selectedDoctorId,
    selectedDate,
    view,
    searchTerm,
    isReassignOpen,
    isBookingOpen,
    setSearchTerm,
    setIsReassignOpen,
    setIsBookingOpen,
    handleChangeView,
    handleChangeDate,
    handleChangeDoctor
  } = useAdminAppointments();

  return (
    <Container maxWidth="xl" sx={{ py: 3, display: 'grid', gap: 2 }}>
      <FiltersBar
        doctors={doctors}
        selectedDoctorId={selectedDoctorId}
        view={view}
        searchTerm={searchTerm}
        onChangeDoctor={handleChangeDoctor}
        onChangeView={handleChangeView}
        onSearch={setSearchTerm}
      />

      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          <MasterCalendar
            view={view}
            date={selectedDate}
            onChangeView={handleChangeView}
            onPrev={() => handleChangeDate(new Date(selectedDate.getTime() - 24*60*60*1000))}
            onNext={() => handleChangeDate(new Date(selectedDate.getTime() + 24*60*60*1000))}
            appointments={appointments}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <AppointmentList appointments={appointments} />
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            <Button variant="outlined" onClick={() => setIsReassignOpen(true)}>Reassign</Button>
            <Button variant="contained" onClick={() => setIsBookingOpen(true)}>Manual Booking</Button>
          </Box>
        </Grid>
      </Grid>

      <ReassignDialog
        open={isReassignOpen}
        onClose={() => setIsReassignOpen(false)}
        doctors={doctors}
        onConfirm={() => setIsReassignOpen(false)}
      />

      <ManualBookingDrawer
        open={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        doctors={doctors}
        onSubmit={() => setIsBookingOpen(false)}
      />
    </Container>
  );
}


