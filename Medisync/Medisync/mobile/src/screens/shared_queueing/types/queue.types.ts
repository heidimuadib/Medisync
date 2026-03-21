// Queue Types and Enums for Shared Queueing System

export enum QueueStatus {
  WAITING = 'WAITING',
  ARRIVED = 'ARRIVED',
  CALLING = 'CALLING',
  SERVING = 'SERVING',
  DONE = 'DONE',
  CANCELLED = 'CANCELLED',
  SKIPPED = 'SKIPPED',
}

export enum QueueType {
  WALK_IN = 'walk-in',
  SCHEDULED = 'appointment',
}

export enum UserRole {
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

// Base interfaces
export interface Patient {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  profilePictureUrl?: string;
  relationshipToUser?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  primaryUserFirstName?: string;
  primaryUserLastName?: string;
  primaryUserEmail?: string;
  primaryUserPhone?: string;
  primaryUserAddress?: string;
  primaryUserDOB?: string;
  primaryUserGender?: string;
  primaryPatientId?: string;
}

export interface Doctor {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  specialization?: string;
  rating?: number;
  consultationFee?: number;
  profilePictureUrl?: string;
}

export interface BaseQueueEntry {
  id: string;
  queueNumber: string;
  status: QueueStatus;
  type: QueueType;
  reasonForVisit?: string;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  appointmentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorQueueEntry extends BaseQueueEntry {
  patient: Patient;
  patientId: string;
  peopleAhead: number;
  etaMinutes?: number;
}

export interface PatientQueueEntry extends BaseQueueEntry {
  doctor: Doctor;
  patientId: string;
  peopleAhead: number;
  etaMinutes?: number;
  isNext?: boolean;
}

export interface StaffQueueEntry extends BaseQueueEntry {
  patient: Patient;
  doctor: Doctor;
  patientId: string;
  doctorId: string;
  peopleAhead: number;
  etaMinutes?: number;
  wasArrivedBeforeSkip?: boolean; // CRITICAL: Track if patient was ARRIVED before being skipped
}

// Stats interfaces
export interface QueueStats {
  total: number;
  waiting: number;
  arrived: number;
  calling: number;
  serving: number;
  done: number;
  cancelled: number;
  skipped: number;
  walkInCount: number;
  scheduledCount: number;
}

export interface DoctorQueueStats extends QueueStats {
  averageWaitTime?: number;
  estimatedWaitTime?: number;
  nextPatient?: DoctorQueueEntry;
  currentPatient?: DoctorQueueEntry;
  averageConsultationTime?: number;
}

export interface PatientQueueStats extends QueueStats {
  myPosition: number;
  estimatedWaitTime?: number;
  isNext: boolean;
}

export interface StaffQueueStats extends QueueStats {
  pendingApprovals: number;
  completedToday: number;
  averageWaitTime?: number;
  estimatedWaitTime?: number;
}

// Filter interfaces
export interface QueueFilters {
  status?: QueueStatus;
  type?: QueueType;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
}

export interface DoctorQueueFilters extends QueueFilters {
  patientName?: string;
  showOnlyWaiting?: boolean;
}

export interface PatientQueueFilters extends QueueFilters {
  doctorName?: string;
}

export interface StaffQueueFilters extends QueueFilters {
  patientName?: string;
  doctorName?: string;
  showPendingOnly?: boolean;
}

// Other interfaces
export interface QueueError {
  message: string;
  code?: string;
  status?: number;
  field?: string;
  details?: any;
}

export interface UseQueueReturn<T = any> {
  queue: T[];
  stats: any;
  status?: any;
  loading: boolean;
  error: QueueError | null;
  refreshQueue: (silent?: boolean) => Promise<any>;
  loadMoreQueue?: () => Promise<void>;
  updateFilters?: (filters: any) => void;
  hasMore?: boolean;
  currentPage?: number;
  filters?: any;
  setFilters?: (filters: any) => void;
  updateLocalEntryStatus?: (entryId: string, newStatus: QueueStatus) => void;
}

// Action interfaces
export interface QueueActions {
  callNextPatient: () => Promise<void>;
  markAsFinished: (queueEntryId: string) => Promise<void>;
  joinQueue: (doctorId: string, reasonForVisit?: string) => Promise<void>;
  leaveQueue: () => Promise<void>;
  confirmReady: (queueEntryId: string) => Promise<void>;
}

// Socket events
export interface QueueSocketEvents {
  'queue:update': (data: any) => void;
  'queue:patient:called': (data: any) => void;
  'queue:patient:next': (data: any) => void;
}

// Toast interface
export interface QueueToast {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  visible: boolean;
  duration?: number;
}

// Notification interface
export interface QueueNotification {
  id: string;
  title: string;
  message: string;
  type: 'queue_update' | 'patient_called' | 'position_change';
  timestamp: string;
  read: boolean;
}

// Component prop interfaces
export interface QueueCardProps {
  entry: any;
  userRole: UserRole;
  onAction?: (action: string, entry: any) => void;
  showActions?: boolean;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export interface QueueListProps {
  items: any[];
  userRole: UserRole;
  onItemPress?: (item: any) => void;
  loading?: boolean;
  emptyMessage?: string;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export interface QueueStatsProps {
  stats: any;
  userRole: UserRole;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export interface QueueFiltersProps {
  filters: any;
  onFiltersChange: (filters: any) => void;
  onReset: () => void;
  loading?: boolean;
  userRole: UserRole;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export interface JoinQueueModalProps {
  visible: boolean;
  onClose: () => void;
  onJoin: (doctorId: string, reasonForVisit?: string) => void;
  loading?: boolean;
  userRole: UserRole;
}

// Platform styles
export interface PlatformStyles {
  mobile: any;
  tablet: any;
  desktop: any;
}

// Sort interfaces
export enum QueueSortField {
  CREATED_AT = 'createdAt',
  QUEUE_NUMBER = 'queueNumber',
  STATUS = 'status',
  TYPE = 'type',
}

export enum QueueSortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export interface QueueSortOptions {
  field: QueueSortField;
  order: QueueSortOrder;
}

// Quick action interfaces
export interface QueueQuickAction {
  id: string;
  label: string;
  icon: string;
  action: string;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}

export interface QueueQuickActionConfig {
  [key: string]: QueueQuickAction[];
}

// Utility functions
export const getQueueStatusColor = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING:
      return '#f59e0b'; // amber
    case QueueStatus.ARRIVED:
      return '#8b5cf6'; // purple
    case QueueStatus.CALLING:
      return '#3b82f6'; // blue
    case QueueStatus.SERVING:
      return '#10b981'; // emerald
    case QueueStatus.DONE:
      return '#6b7280'; // gray
    case QueueStatus.CANCELLED:
      return '#ef4444'; // red
    case QueueStatus.SKIPPED:
      return '#f59e0b'; // amber (same as waiting but distinct label)
    default:
      return '#6b7280';
  }
};

export const getQueueStatusLabel = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING:
      return 'Waiting';
    case QueueStatus.ARRIVED:
      return 'Arrived';
    case QueueStatus.CALLING:
      return 'Calling';
    case QueueStatus.SERVING:
      return 'Serving';
    case QueueStatus.DONE:
      return 'Done';
    case QueueStatus.CANCELLED:
      return 'Cancelled';
    case QueueStatus.SKIPPED:
      return 'Skipped';
    default:
      return status;
  }
};

export const getQueueTypeColor = (type: QueueType): string => {
  switch (type) {
    case QueueType.WALK_IN:
      return '#3b82f6';
    case QueueType.SCHEDULED:
      return '#10b981';
    default:
      return '#6b7280';
  }
};

export const getQueueTypeLabel = (type: QueueType): string => {
  switch (type) {
    case QueueType.WALK_IN:
      return 'Walk-in';
    case QueueType.SCHEDULED:
      return 'Scheduled';
    default:
      return type;
  }
};

export const formatQueueTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatQueueDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const isQueueEntryToday = (dateString: string): boolean => {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

export const getQueueWaitTime = (createdAt: string): number => {
  const created = new Date(createdAt);
  const now = new Date();
  return Math.floor((now.getTime() - created.getTime()) / (1000 * 60)); // minutes
};

export const getEstimatedWaitTime = (peopleAhead: number, averageWaitTime?: number): number => {
  if (!averageWaitTime) return peopleAhead * 15; // Default 15 minutes per person
  return peopleAhead * averageWaitTime;
};
