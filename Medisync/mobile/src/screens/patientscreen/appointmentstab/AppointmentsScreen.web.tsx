import React from 'react';
import AppointmentsLayout from '../sharedUI/appointments/components/AppointmentsLayout';
import { useAppointmentLogic } from '../sharedlogic/appointments/useAppointmentLogic';

export default function AppointmentsScreenWeb() {
  const logic = useAppointmentLogic();
  
  return (
    <AppointmentsLayout
      appointments={logic.appointments}
      pastAppointments={logic.pastAppointments}
      doctorList={logic.doctorList}
      loading={logic.loading}
      showHistory={logic.showHistory}
      onCreateAppointment={() => logic.setShowBookingModal(true)}
      onEditAppointment={(appointment) => {
        // TODO: Implement edit functionality
        console.log('Edit appointment:', appointment);
      }}
      onCancelAppointment={(appointment) => logic.handleCancel(appointment.id)}
      onShowHistory={() => logic.setShowHistory(true)}
      onHideHistory={() => logic.setShowHistory(false)}
      formatAppointmentTime={logic.formatAppointmentTime}
      formatAppointmentDate={logic.formatAppointmentDate}
    />
  );
}

