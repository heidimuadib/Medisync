import React, { useState } from 'react';
import { Container, Grid, Button, Box } from '@mui/material';
import { useAdminAppointments } from '../logic/useAdminAppointments';
import FiltersBar from '../UI/FiltersBar';
import ManualBookingDrawer from '../UI/ManualBookingDrawer';
import AvailabilityModal from '../UI/AvailabilityModal';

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
    isBookingOpen,
    setSearchTerm,
    setIsBookingOpen,
    handleChangeView,
    handleChangeDate,
    handleChangeDoctor
  } = useAdminAppointments();

  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);

  const handleManageAvailability = () => {
    if (selectedDoctorId !== 'ALL') {
      setIsAvailabilityOpen(true);
    }
  };

  const getSelectedDoctorName = () => {
    if (selectedDoctorId === 'ALL') return '';
    const doctor = doctors.find(d => d.id === selectedDoctorId);
    return doctor ? `${doctor.first_name} ${doctor.last_name}` : '';
  };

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
        onAddBooking={() => setIsBookingOpen(true)}
        onManageAvailability={handleManageAvailability}
      />

      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          {/* Calendar view coming soon */}
          <Box sx={{ p: 4, textAlign: 'center', color: 'gray' }}>Calendar view coming soon</Box>
        </Grid>
        <Grid item xs={12} md={4}>
          {/* Appointment list coming soon */}
          <Box sx={{ p: 4, textAlign: 'center', color: 'gray' }}>Appointment list coming soon</Box>
        </Grid>
      </Grid>

      <ManualBookingDrawer
        open={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        doctors={doctors}
        onSubmit={() => setIsBookingOpen(false)}
      />

      <AvailabilityModal
        open={isAvailabilityOpen}
        onClose={() => setIsAvailabilityOpen(false)}
        doctorId={selectedDoctorId as string}
        doctorName={getSelectedDoctorName()}
      />
    </Container>
  );
}


