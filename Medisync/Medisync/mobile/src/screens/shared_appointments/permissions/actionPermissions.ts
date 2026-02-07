import { UserRole, AppointmentAction } from './rolePermissions';

// Action-specific permission configurations
export interface ActionPermissionConfig {
  action: AppointmentAction;
  roles: UserRole[];
  requiresConfirmation: boolean;
  confirmationMessage?: string;
  icon?: string;
  color?: string;
  destructive?: boolean;
}

// Action permission configurations
export const actionPermissions: ActionPermissionConfig[] = [
  {
    action: AppointmentAction.VIEW,
    roles: [UserRole.DOCTOR, UserRole.PATIENT, UserRole.STAFF],
    requiresConfirmation: false,
    icon: 'eye',
    color: '#6B7280',
  },
  {
    action: AppointmentAction.BOOK,
    roles: [UserRole.PATIENT],
    requiresConfirmation: false,
    icon: 'calendar-plus',
    color: '#10B981',
  },
  {
    action: AppointmentAction.CANCEL,
    roles: [UserRole.DOCTOR, UserRole.PATIENT, UserRole.STAFF],
    requiresConfirmation: true,
    confirmationMessage: 'Are you sure you want to cancel this appointment?',
    icon: 'x-circle',
    color: '#EF4444',
    destructive: true,
  },
  {
    action: AppointmentAction.RESCHEDULE,
    roles: [UserRole.PATIENT, UserRole.STAFF],
    requiresConfirmation: false,
    icon: 'calendar-edit',
    color: '#F59E0B',
  },
  {
    action: AppointmentAction.APPROVE,
    roles: [UserRole.STAFF],
    requiresConfirmation: true,
    confirmationMessage: 'Approve this appointment?',
    icon: 'check-circle',
    color: '#10B981',
  },
  {
    action: AppointmentAction.REJECT,
    roles: [UserRole.STAFF],
    requiresConfirmation: true,
    confirmationMessage: 'Reject this appointment?',
    icon: 'x-circle',
    color: '#EF4444',
    destructive: true,
  },
  {
    action: AppointmentAction.START_CONSULTATION,
    roles: [UserRole.DOCTOR],
    requiresConfirmation: true,
    confirmationMessage: 'Start consultation with this patient?',
    icon: 'play-circle',
    color: '#8B5CF6',
  },
  {
    action: AppointmentAction.END_CONSULTATION,
    roles: [UserRole.DOCTOR],
    requiresConfirmation: true,
    confirmationMessage: 'End consultation?',
    icon: 'stop-circle',
    color: '#6B7280',
  },
  {
    action: AppointmentAction.ADD_NOTES,
    roles: [UserRole.DOCTOR, UserRole.STAFF],
    requiresConfirmation: false,
    icon: 'edit',
    color: '#3B82F6',
  },
  {
    action: AppointmentAction.CHECK_IN,
    roles: [UserRole.PATIENT],
    requiresConfirmation: true,
    confirmationMessage: 'Check in to this appointment?',
    icon: 'log-in',
    color: '#10B981',
  },
  {
    action: AppointmentAction.MARK_NO_SHOW,
    roles: [UserRole.DOCTOR, UserRole.STAFF],
    requiresConfirmation: true,
    confirmationMessage: 'Mark patient as no-show?',
    icon: 'user-x',
    color: '#F59E0B',
    destructive: true,
  },
  {
    action: AppointmentAction.VIEW_PATIENT_INFO,
    roles: [UserRole.DOCTOR, UserRole.STAFF],
    requiresConfirmation: false,
    icon: 'user',
    color: '#6B7280',
  },
  {
    action: AppointmentAction.VIEW_DOCTOR_INFO,
    roles: [UserRole.PATIENT, UserRole.STAFF],
    requiresConfirmation: false,
    icon: 'user-md',
    color: '#6B7280',
  },
  {
    action: AppointmentAction.MANAGE_SCHEDULE,
    roles: [UserRole.DOCTOR],
    requiresConfirmation: false,
    icon: 'calendar',
    color: '#3B82F6',
  },
];

// Get permission config for an action
export const getActionPermissionConfig = (action: AppointmentAction): ActionPermissionConfig | undefined => {
  return actionPermissions.find(config => config.action === action);
};

// Check if action requires confirmation
export const requiresConfirmation = (action: AppointmentAction): boolean => {
  const config = getActionPermissionConfig(action);
  return config?.requiresConfirmation ?? false;
};

// Get confirmation message for action
export const getConfirmationMessage = (action: AppointmentAction): string => {
  const config = getActionPermissionConfig(action);
  return config?.confirmationMessage ?? 'Are you sure?';
};

// Check if action is destructive
export const isDestructiveAction = (action: AppointmentAction): boolean => {
  const config = getActionPermissionConfig(action);
  return config?.destructive ?? false;
};

// Get action icon
export const getActionIcon = (action: AppointmentAction): string => {
  const config = getActionPermissionConfig(action);
  return config?.icon ?? 'help-circle';
};

// Get action color
export const getActionColor = (action: AppointmentAction): string => {
  const config = getActionPermissionConfig(action);
  return config?.color ?? '#6B7280';
};

// Get actions available for a role
export const getActionsForRole = (role: UserRole): ActionPermissionConfig[] => {
  return actionPermissions.filter(config => config.roles.includes(role));
};

// Get action button configuration
export const getActionButtonConfig = (action: AppointmentAction) => {
  const config = getActionPermissionConfig(action);
  if (!config) return null;
  
  return {
    icon: config.icon,
    color: config.color,
    destructive: config.destructive,
    requiresConfirmation: config.requiresConfirmation,
    confirmationMessage: config.confirmationMessage,
  };
};

// Action grouping for UI organization
export const actionGroups = {
  primary: [
    AppointmentAction.BOOK,
    AppointmentAction.START_CONSULTATION,
    AppointmentAction.APPROVE,
    AppointmentAction.CHECK_IN,
  ],
  secondary: [
    AppointmentAction.RESCHEDULE,
    AppointmentAction.ADD_NOTES,
    AppointmentAction.VIEW_PATIENT_INFO,
    AppointmentAction.VIEW_DOCTOR_INFO,
  ],
  destructive: [
    AppointmentAction.CANCEL,
    AppointmentAction.REJECT,
    AppointmentAction.MARK_NO_SHOW,
  ],
  informational: [
    AppointmentAction.VIEW,
    AppointmentAction.END_CONSULTATION,
    AppointmentAction.MANAGE_SCHEDULE,
  ],
};

// Get action group
export const getActionGroup = (action: AppointmentAction): string => {
  for (const [groupName, actions] of Object.entries(actionGroups)) {
    if (actions.includes(action)) {
      return groupName;
    }
  }
  return 'other';
};

// Action priority for UI ordering
export const actionPriority = {
  [AppointmentAction.VIEW]: 1,
  [AppointmentAction.BOOK]: 2,
  [AppointmentAction.START_CONSULTATION]: 3,
  [AppointmentAction.APPROVE]: 4,
  [AppointmentAction.CHECK_IN]: 5,
  [AppointmentAction.RESCHEDULE]: 6,
  [AppointmentAction.ADD_NOTES]: 7,
  [AppointmentAction.END_CONSULTATION]: 8,
  [AppointmentAction.CANCEL]: 9,
  [AppointmentAction.REJECT]: 10,
  [AppointmentAction.MARK_NO_SHOW]: 11,
  [AppointmentAction.VIEW_PATIENT_INFO]: 12,
  [AppointmentAction.VIEW_DOCTOR_INFO]: 13,
  [AppointmentAction.MANAGE_SCHEDULE]: 14,
};

// Sort actions by priority
export const sortActionsByPriority = (actions: AppointmentAction[]): AppointmentAction[] => {
  return actions.sort((a, b) => {
    const priorityA = actionPriority[a] ?? 999;
    const priorityB = actionPriority[b] ?? 999;
    return priorityA - priorityB;
  });
};
