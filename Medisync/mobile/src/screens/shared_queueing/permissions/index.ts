import { Platform } from 'react-native';

// Queue action enum
export enum QueueAction {
  VIEW_QUEUE = 'VIEW_QUEUE',
  CALL_NEXT = 'CALL_NEXT',
  MARK_FINISHED = 'MARK_FINISHED',
  SKIP_PATIENT = 'SKIP_PATIENT',
  JOIN_QUEUE = 'JOIN_QUEUE',
  LEAVE_QUEUE = 'LEAVE_QUEUE',
  CONFIRM_READY = 'CONFIRM_READY',
  VIEW_DETAILS = 'VIEW_DETAILS',
  MANAGE_QUEUE = 'MANAGE_QUEUE',
  APPROVE_QUEUE = 'APPROVE_QUEUE',
  REJECT_QUEUE = 'REJECT_QUEUE',
}

// User roles (re-exported from types for consistency)
export enum UserRole {
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

// Role-based permissions
export const rolePermissions = {
  [UserRole.DOCTOR]: [
    QueueAction.VIEW_QUEUE,
    QueueAction.CALL_NEXT,
    QueueAction.MARK_FINISHED,
    QueueAction.SKIP_PATIENT,
    QueueAction.VIEW_DETAILS,
    QueueAction.MANAGE_QUEUE,
  ],
  [UserRole.PATIENT]: [
    QueueAction.VIEW_QUEUE,
    QueueAction.JOIN_QUEUE,
    QueueAction.LEAVE_QUEUE,
    QueueAction.CONFIRM_READY,
    QueueAction.VIEW_DETAILS,
  ],
  [UserRole.STAFF]: [
    QueueAction.VIEW_QUEUE,
    QueueAction.MANAGE_QUEUE,
    QueueAction.APPROVE_QUEUE,
    QueueAction.REJECT_QUEUE,
    QueueAction.VIEW_DETAILS,
  ],
};

// Check if user can perform specific action
export const canPerformAction = (userRole: UserRole, action: QueueAction): boolean => {
  const permissions = rolePermissions[userRole] || [];
  return permissions.includes(action);
};

// Get available actions for a role
export const getRoleActions = (userRole: UserRole): QueueAction[] => {
  return rolePermissions[userRole] || [];
};

// Specific permission checks
export const canViewQueue = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.VIEW_QUEUE);
};

export const canModifyQueue = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.MANAGE_QUEUE);
};

export const canCallPatient = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.CALL_NEXT);
};

export const canMarkFinished = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.MARK_FINISHED);
};

export const canJoinQueue = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.JOIN_QUEUE);
};

export const canLeaveQueue = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.LEAVE_QUEUE);
};

export const canSkipPatient = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.SKIP_PATIENT);
};

export const canConfirmReady = (userRole: UserRole): boolean => {
  return canPerformAction(userRole, QueueAction.CONFIRM_READY);
};

// Get all available actions for a role
export const getAvailableActions = (userRole: UserRole): QueueAction[] => {
  return getRoleActions(userRole);
};

// Action descriptions
export const actionDescriptions = {
  [QueueAction.VIEW_QUEUE]: 'View queue information',
  [QueueAction.CALL_NEXT]: 'Call next patient',
  [QueueAction.MARK_FINISHED]: 'Mark consultation as finished',
  [QueueAction.SKIP_PATIENT]: 'Skip current patient',
  [QueueAction.JOIN_QUEUE]: 'Join the queue',
  [QueueAction.LEAVE_QUEUE]: 'Leave the queue',
  [QueueAction.CONFIRM_READY]: 'Confirm ready for consultation',
  [QueueAction.VIEW_DETAILS]: 'View patient details',
  [QueueAction.MANAGE_QUEUE]: 'Manage queue settings',
  [QueueAction.APPROVE_QUEUE]: 'Approve queue entry',
  [QueueAction.REJECT_QUEUE]: 'Reject queue entry',
};

// Get action description
export const getActionDescription = (action: QueueAction): string => {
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
  return roleDisplayNames[role] || 'Unknown';
};

