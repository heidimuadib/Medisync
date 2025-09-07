import React from 'react';
import AppointmentsLayout from '../sharedUI/appointments/components/AppointmentsLayout';
import { useAppointmentLogic } from '../sharedlogic/appointments/useAppointmentLogic';

export default function AppointmentsScreen() {
  const logic = useAppointmentLogic();
  
  return (
    <AppointmentsLayout
      appointments={logic.appointments}
      pastAppointments={logic.pastAppointments}
      doctorList={logic.doctorList}
      loading={logic.loading}
      showHistory={logic.showHistory}
      showBookingModal={logic.showBookingModal}
      bookingStep={logic.bookingStep}
      selectedDoctor={logic.selectedDoctor}
      date={logic.date}
      time={logic.time}
      reason={logic.reason}
      setShowBookingModal={logic.setShowBookingModal}
      setBookingStep={logic.setBookingStep}
      setSelectedDoctor={logic.setSelectedDoctor}
      setDate={logic.setDate}
      setTime={logic.setTime}
      setReason={logic.setReason}
      onCreateAppointment={() => logic.setShowBookingModal(true)}
      onEditAppointment={(appointment) => {
        // TODO: Implement edit functionality
        console.log('Edit appointment:', appointment);
      }}
      onCancelAppointment={(appointment) => logic.handleCancel(appointment.id)}
      onShowHistory={() => logic.setShowHistory(true)}
      onHideHistory={() => logic.setShowHistory(false)}
      onConfirmBooking={async () => {
        await logic.refreshAppointments();
        logic.setShowBookingModal(false);
        logic.resetBooking();
      }}
      resetBooking={logic.resetBooking}
      formatAppointmentTime={logic.formatAppointmentTime}
      formatAppointmentDate={logic.formatAppointmentDate}
    />
  );
}

