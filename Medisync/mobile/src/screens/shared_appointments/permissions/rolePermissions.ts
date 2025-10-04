// User roles in the system
export enum UserRole {
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

// Available appointment actions
export enum AppointmentAction {
  VIEW = 'VIEW',
  BOOK = 'BOOK',
  CANCEL = 'CANCEL',
  RESCHEDULE = 'RESCHEDULE',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  START_CONSULTATION = 'START_CONSULTATION',
  END_CONSULTATION = 'END_CONSULTATION',
  ADD_NOTES = 'ADD_NOTES',
  CHECK_IN = 'CHECK_IN',
  MARK_NO_SHOW = 'MARK_NO_SHOW',
  VIEW_PATIENT_INFO = 'VIEW_PATIENT_INFO',
  VIEW_DOCTOR_INFO = 'VIEW_DOCTOR_INFO',
  MANAGE_SCHEDULE = 'MANAGE_SCHEDULE',
}

// Role-based permissions mapping
export const rolePermissions = {
  [UserRole.DOCTOR]: [
    AppointmentAction.VIEW,
    AppointmentAction.START_CONSULTATION,
    AppointmentAction.END_CONSULTATION,
    AppointmentAction.ADD_NOTES,
    AppointmentAction.VIEW_PATIENT_INFO,
    AppointmentAction.MARK_NO_SHOW,
    AppointmentAction.MANAGE_SCHEDULE,
  ],
  [UserRole.PATIENT]: [
    AppointmentAction.VIEW,
    AppointmentAction.BOOK,
    AppointmentAction.CANCEL,
    AppointmentAction.RESCHEDULE,
    AppointmentAction.CHECK_IN,
    AppointmentAction.VIEW_DOCTOR_INFO,
  ],
  [UserRole.STAFF]: [
    AppointmentAction.VIEW,
    AppointmentAction.APPROVE,
    AppointmentAction.REJECT,
    AppointmentAction.CANCEL,
    AppointmentAction.ADD_NOTES,
    AppointmentAction.VIEW_PATIENT_INFO,
    AppointmentAction.VIEW_DOCTOR_INFO,
    AppointmentAction.MARK_NO_SHOW,
  ],
};

// Permission checking utility
export const canPerformAction = (role: UserRole, action: AppointmentAction): boolean => {
  return rolePermissions[role]?.includes(action) ?? false;
};

// Get all actions available to a role
export const getRoleActions = (role: UserRole): AppointmentAction[] => {
  return rolePermissions[role] || [];
};

// Check if user can view appointment details
export const canViewAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  // All roles can view appointments
  return true;
};

// Check if user can modify appointment
export const canModifyAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  switch (role) {
    case UserRole.DOCTOR:
      return appointmentStatus === 'SCHEDULED' || appointmentStatus === 'IN_PROGRESS';
    case UserRole.PATIENT:
      return appointmentStatus === 'SCHEDULED' || appointmentStatus === 'PENDING';
    case UserRole.STAFF:
      return appointmentStatus === 'PENDING' || appointmentStatus === 'SCHEDULED';
    default:
      return false;
  }
};

// Check if user can cancel appointment
export const canCancelAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  switch (role) {
    case UserRole.DOCTOR:
      return appointmentStatus === 'SCHEDULED' || appointmentStatus === 'IN_PROGRESS';
    case UserRole.PATIENT:
      return appointmentStatus === 'SCHEDULED' || appointmentStatus === 'PENDING';
    case UserRole.STAFF:
      return ['PENDING', 'SCHEDULED', 'APPROVED'].includes(appointmentStatus);
    default:
      return false;
  }
};

// Check if user can reschedule appointment
export const canRescheduleAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  switch (role) {
    case UserRole.PATIENT:
      return appointmentStatus === 'SCHEDULED' || appointmentStatus === 'PENDING';
    case UserRole.STAFF:
      return ['PENDING', 'SCHEDULED', 'APPROVED'].includes(appointmentStatus);
    default:
      return false;
  }
};

// Check if user can start consultation
export const canStartConsultation = (role: UserRole, appointmentStatus: string): boolean => {
  return role === UserRole.DOCTOR && appointmentStatus === 'SCHEDULED';
};

// Check if user can end consultation
export const canEndConsultation = (role: UserRole, appointmentStatus: string): boolean => {
  return role === UserRole.DOCTOR && appointmentStatus === 'IN_PROGRESS';
};

// Check if user can check in
export const canCheckIn = (role: UserRole, appointmentStatus: string): boolean => {
  return role === UserRole.PATIENT && appointmentStatus === 'SCHEDULED';
};

// Check if user can approve appointment
export const canApproveAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  return role === UserRole.STAFF && appointmentStatus === 'PENDING';
};

// Check if user can reject appointment
export const canRejectAppointment = (role: UserRole, appointmentStatus: string): boolean => {
  return role === UserRole.STAFF && appointmentStatus === 'PENDING';
};

// Get available actions for a specific appointment
export const getAvailableActions = (role: UserRole, appointmentStatus: string): AppointmentAction[] => {
  const actions: AppointmentAction[] = [];
  
  // Base actions
  if (canViewAppointment(role, appointmentStatus)) {
    actions.push(AppointmentAction.VIEW);
  }
  
  // Role-specific actions
  switch (role) {
    case UserRole.DOCTOR:
      if (canStartConsultation(role, appointmentStatus)) {
        actions.push(AppointmentAction.START_CONSULTATION);
      }
      if (canEndConsultation(role, appointmentStatus)) {
        actions.push(AppointmentAction.END_CONSULTATION);
      }
      if (canCancelAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.CANCEL);
      }
      actions.push(AppointmentAction.ADD_NOTES);
      actions.push(AppointmentAction.VIEW_PATIENT_INFO);
      actions.push(AppointmentAction.MARK_NO_SHOW);
      break;
      
    case UserRole.PATIENT:
      if (canCancelAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.CANCEL);
      }
      if (canRescheduleAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.RESCHEDULE);
      }
      if (canCheckIn(role, appointmentStatus)) {
        actions.push(AppointmentAction.CHECK_IN);
      }
      actions.push(AppointmentAction.VIEW_DOCTOR_INFO);
      break;
      
    case UserRole.STAFF:
      if (canApproveAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.APPROVE);
      }
      if (canRejectAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.REJECT);
      }
      if (canCancelAppointment(role, appointmentStatus)) {
        actions.push(AppointmentAction.CANCEL);
      }
      actions.push(AppointmentAction.ADD_NOTES);
      actions.push(AppointmentAction.VIEW_PATIENT_INFO);
      actions.push(AppointmentAction.VIEW_DOCTOR_INFO);
      actions.push(AppointmentAction.MARK_NO_SHOW);
      break;
  }
  
  return actions;
};

// Permission descriptions for UI
export const actionDescriptions = {
  [AppointmentAction.VIEW]: 'View appointment details',
  [AppointmentAction.BOOK]: 'Book new appointment',
  [AppointmentAction.CANCEL]: 'Cancel appointment',
  [AppointmentAction.RESCHEDULE]: 'Reschedule appointment',
  [AppointmentAction.APPROVE]: 'Approve appointment',
  [AppointmentAction.REJECT]: 'Reject appointment',
  [AppointmentAction.START_CONSULTATION]: 'Start consultation',
  [AppointmentAction.END_CONSULTATION]: 'End consultation',
  [AppointmentAction.ADD_NOTES]: 'Add notes',
  [AppointmentAction.CHECK_IN]: 'Check in to appointment',
  [AppointmentAction.MARK_NO_SHOW]: 'Mark as no-show',
  [AppointmentAction.VIEW_PATIENT_INFO]: 'View patient information',
  [AppointmentAction.VIEW_DOCTOR_INFO]: 'View doctor information',
  [AppointmentAction.MANAGE_SCHEDULE]: 'Manage schedule',
};

// Get action description
export const getActionDescription = (action: AppointmentAction): string => {
  return actionDescriptions[action] || 'Unknown action';
};

// Role display names
export const roleDisplayNames = {
  [UserRole.DOCTOR]: 'Doctor',
  [UserRole.PATIENT]: 'Patient',
  [UserRole.STAFF]: 'Staff',
};

// Get role display name
export const getRoleDisplayName = (role: UserRole): string => {
  return roleDisplayNames[role] || 'Unknown Role';
};
