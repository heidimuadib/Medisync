// Main exports for shared appointments module

// Export theme system
export { default as appointmentTheme } from './theme';
export {
  isWeb,
  isMobile,
  roleThemes,
  platformStyles,
  getStatusColor,
  getRoleTheme,
  getPlatformStyles,
  commonStyles
} from './theme';

// Export types (explicit to avoid conflicts)
export {
  AppointmentStatus,
  Patient,
  Doctor,
  BaseAppointment,
  DoctorAppointment,
  PatientAppointment,
  StaffAppointment,
  AppointmentListResponse,
  AppointmentUpdateResponse,
  AppointmentFormData,
  AppointmentBookingData,
  DoctorAvailability,
  AppointmentError,
  UseAppointmentsReturn,
  getAppointmentStatusColor,
  getAppointmentStatusLabel,
  formatAppointmentDate,
  isAppointmentToday,
  isAppointmentUpcoming,
  // Type aliases to avoid conflicts
  AppointmentFilters as AppointmentFiltersType,
  DoctorAppointmentFilters,
  PatientAppointmentFilters,
  StaffAppointmentFilters,
  AppointmentStats as AppointmentStatsType
} from './types';

// Export UserRole from permissions (single source of truth)
export { UserRole, AppointmentAction } from './permissions';

// Export services
export { appointmentService } from './services';

// Export hooks
export * from './hooks';

// Export permissions (excluding UserRole to avoid conflict)
export {
  rolePermissions,
  canPerformAction,
  getRoleActions,
  canViewAppointment,
  canModifyAppointment,
  canCancelAppointment,
  canRescheduleAppointment,
  canStartConsultation,
  canEndConsultation,
  canCheckIn,
  canApproveAppointment,
  canRejectAppointment,
  getAvailableActions,
  actionDescriptions,
  getActionDescription,
  roleDisplayNames,
  getRoleDisplayName
} from './permissions';

// Export UI components (explicit to avoid conflicts)
export {
  AppointmentCard,
  AppointmentList,
  FloatingAppointmentAction,
  AppointmentTabs,
  Stepper,
  BookingSuccessPopup,
  DateTimePicker,
  DoctorPicker,
  DoctorAppointmentCard,
  NextAppointmentCard,
  DoctorAppointmentList,
  StaffAppointmentCard,
  ApprovalCard,
  StaffAppointmentList,
  BookingFlow,
  ConfirmBooking,
  DoctorDetails,
  StepConfirm,
  StepDateTime,
  StepDoctor,
  StepSuccess,
  // Component aliases to avoid conflicts
  AppointmentStats as AppointmentStatsComponent,
  AppointmentFilters as AppointmentFiltersComponent,
  BookingSuccessPopup as PatientBookingSuccessPopup,
  DateTimePicker as PatientDateTimePicker,
  DoctorPicker as PatientDoctorPicker
} from './ui';
