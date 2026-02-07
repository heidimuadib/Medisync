// Export all hooks with explicit exports to avoid module resolution issues
// @ts-ignore - TS resolver sometimes fails on .ts in some setups
export * from './useAppointments';

export {
  useAppointmentActions,
  useAppointmentManagement
} from './useAppointmentActions';

export { usePatientAppointmentActions } from './usePatientAppointmentActions';

export { useBookingStepper } from './useBookingStepper';
export { useSelectDoctor } from './useSelectDoctor';
export { useSelectDateTime } from './useSelectDateTime';
export { useConfirmBooking } from './useConfirmBooking';
export { useDoctorDetails } from './useDoctorDetails';
export { useFloatingAppointmentAction } from './useFloatingAppointmentAction';
export { useAppointmentScreenLogic } from './useAppointmentScreenLogic';
export { useAppointmentHandlers } from './useAppointmentHandlers';
export { useAppointmentSocket } from './useAppointmentSocket';
