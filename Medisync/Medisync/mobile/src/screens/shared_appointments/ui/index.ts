// Export all UI components with explicit re-exports to resolve conflicts
export {
  AppointmentCard,
  AppointmentList,
  AppointmentStats,
  AppointmentFilters,
  AppointmentCalendar,
  FloatingAppointmentAction,
  AppointmentTabs,
  Stepper,
  AppointmentSuccessModal as BookingSuccessPopup,
  DateTimePicker,
  DoctorPicker,
  RescheduleModal
} from './shared';

export {
  NextAppointmentCard
} from './doctor';

export {
  AppointmentDetailsModal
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

