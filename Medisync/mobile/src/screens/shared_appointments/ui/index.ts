// Export all UI components with explicit re-exports to resolve conflicts
export {
  AppointmentCard,
  AppointmentList,
  AppointmentStats,
  AppointmentFilters,
  FloatingAppointmentAction,
  AppointmentTabs,
  Stepper,
  BookingSuccessPopup,
  DateTimePicker,
  DoctorPicker
} from './shared';

export {
  DoctorAppointmentCard,
  NextAppointmentCard,
  DoctorAppointmentList
} from './doctor';

export {
  StaffAppointmentCard,
  ApprovalCard,
  StaffAppointmentList
} from './staff';

// Patient components with explicit re-exports to avoid conflicts
export { 
  BookingFlow,
  ConfirmBooking,
  DoctorDetails,
  StepConfirm,
  StepDateTime,
  StepDoctor,
  StepSuccess
} from './patient';

// Re-export patient components with aliases to avoid conflicts with shared
export { 
  BookingSuccessPopup as PatientBookingSuccessPopup,
  DateTimePicker as PatientDateTimePicker,
  DoctorPicker as PatientDoctorPicker
} from './patient';
