// Main exports for shared queueing module

// Export UserRole from permissions (single source of truth)
export { UserRole, QueueAction } from './permissions';

// Export services
export { queueService } from './services';

// Export hooks
export * from './hooks';

// Export permissions (excluding UserRole to avoid conflict)
export {
  rolePermissions,
  canPerformAction,
  getRoleActions,
  canViewQueue,
  canModifyQueue,
  canCallPatient,
  canMarkFinished,
  canJoinQueue,
  canLeaveQueue,
  canSkipPatient,
  canConfirmReady,
  getAvailableActions,
  actionDescriptions,
  getActionDescription,
  roleDisplayNames,
  getRoleDisplayName
} from './permissions';

// Export UI components
export {
  NowServingCard,
  MyQueueCard,
  FloatingActionButton,
  JoinQueueModal,
  QueueToast,
  // Individual status cards
  NextAndUpcomingCard,
  // Role-specific containers
  DoctorQueueContainer,
  PatientQueueContainer,
  StaffQueueContainer,
  // Role-specific components
  DoctorQueueCard,
  PatientQueueCard,
  StaffQueueCard
} from './ui';