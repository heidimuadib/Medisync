import { Platform } from 'react-native';

// Appointment status enum matching backend
export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
  IN_PROGRESS = 'IN_PROGRESS',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RESCHEDULED = 'RESCHEDULED',
  EXPIRED = 'EXPIRED',
}

// User roles
export enum UserRole {
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

// Patient information interface
export interface Patient {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
  address?: string;
  profilePictureUrl?: string;
  relationshipToUser?: string;
  primaryUserFirstName?: string;
  primaryUserLastName?: string;
  primaryUserEmail?: string;
  primaryUserPhone?: string;
  primaryUserAddress?: string;
  primaryUserDOB?: string;
  primaryUserGender?: string;
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
}

// Doctor information interface
export interface Doctor {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  specialization?: string;
  profilePictureUrl?: string;
  bio?: string;
  experience?: number;
  rating?: number;
  consultationFee?: number;
  clinic?: string; // Restored field
  address?: string; // add address for clinic location display
  qualifications?: string[];
  languages?: string[];
  availability?: {
    days: number[];
    startTime: string;
    endTime: string;
  };
}

// Base appointment interface
export interface BaseAppointment {
  id: string;
  appointmentDate: string; // YYYY-MM-DD
  status: AppointmentStatus;
  reasonForVisit?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  queueNumber?: number;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
}

// Doctor appointment interface (from doctor's perspective)
export interface DoctorAppointment extends BaseAppointment {
  patient: Patient;
}

// Patient appointment interface (from patient's perspective)
export interface PatientAppointment extends BaseAppointment {
  doctor: Doctor;
  patient?: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    relationship_to_user: string;
    date_of_birth?: string;
    gender?: string;
    address?: string;
    primaryUserFirstName?: string;
    primaryUserLastName?: string;
  };
  canCancel?: boolean;
  canReschedule?: boolean;
  canCheckIn?: boolean;
}

// Staff appointment interface (from staff's perspective)
export interface StaffAppointment extends BaseAppointment {
  patient: Patient;
  doctor: Doctor;
  approvalNotes?: string;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
}

// Appointment filters
export interface AppointmentFilters {
  status?: AppointmentStatus | string;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
  page?: number;
  limit?: number;
  sortField?: AppointmentSortField;
  sortOrder?: AppointmentSortOrder;
  doctorId?: string;
  patientId?: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

// Doctor-specific filters
export interface DoctorAppointmentFilters extends AppointmentFilters {
  patientName?: string;
}

// Patient-specific filters
export interface PatientAppointmentFilters extends Omit<AppointmentFilters, 'status'> {
  status?: AppointmentStatus | string; // Allow comma-separated strings for multiple statuses
  doctorName?: string;
  showUpcoming?: boolean;
  showPast?: boolean;
}

// Staff-specific filters
export interface StaffAppointmentFilters extends AppointmentFilters {
  patientName?: string;
  doctorName?: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

// Appointment statistics
export interface AppointmentStats {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  noShow: number;
  inProgress: number;
  pending: number;
  approved: number;
  rejected: number;
  expired: number;
  rescheduled: number;
  todayCount: number;
  thisWeekCount: number;
}

// Doctor-specific stats
export interface DoctorAppointmentStats extends AppointmentStats {
  nextAppointment?: DoctorAppointment;
  averageConsultationTime?: number;
}

// Patient-specific stats
export interface PatientAppointmentStats extends AppointmentStats {
  upcoming: number;
  nextAppointment?: PatientAppointment;
}

// Staff-specific stats
export interface StaffAppointmentStats extends AppointmentStats {
  pendingApprovals: number;
  approvedToday: number;
  rejectedToday: number;
}

// Doctor availability (simplified for date-only bookings)
export interface DoctorAvailability {
  date: string; // YYYY-MM-DD
  isAvailable: boolean;
  exceptions?: string[]; // dates when doctor is not available
}

// Schedule interface
export interface DoctorSchedule {
  dayOfWeek: number; // 0=Sunday, 1=Monday, etc.
  startTime: string; // HH:mm:ss
  endTime: string; // HH:mm:ss
  isActive: boolean;
  breakStartTime?: string;
  breakEndTime?: string;
}

// Appointment booking data
export interface AppointmentBookingData {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  reasonForVisit?: string;
  notes?: string;
  patientId?: string; // for staff booking on behalf of patient
}

// Appointment form data for updates
export interface AppointmentFormData {
  appointmentDate?: string;
  reasonForVisit?: string;
  notes?: string;
  status?: AppointmentStatus;
}

// API response types
export interface AppointmentListResponse<T = BaseAppointment> {
  appointments: T[];
  stats: AppointmentStats;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AppointmentUpdateResponse<T = BaseAppointment> {
  success: boolean;
  appointment: T;
  message?: string;
}

// Error types
export interface AppointmentError {
  code: string;
  message: string;
  field?: string;
  details?: any;
}

// Hook return types
export interface UseAppointmentsReturn<T = BaseAppointment, F = AppointmentFilters> {
  appointments: T[];
  stats: AppointmentStats;
  loading: boolean;
  error: AppointmentError | null;
  filters: F;
  setFilters: (filters: Partial<F>) => void;
  refreshAppointments: () => Promise<void>;
  loadMoreAppointments: () => Promise<void>;
  hasMore: boolean;
}

// Appointment actions interface
export interface AppointmentActions {
  updateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
  addNotes: (appointmentId: string, notes: string) => Promise<void>;
  cancelAppointment: (appointmentId: string, reason?: string) => Promise<void>;
  rescheduleAppointment: (appointmentId: string, newDate: string, newTime: string) => Promise<void>;
  approveAppointment: (appointmentId: string, notes?: string) => Promise<void>;
  rejectAppointment: (appointmentId: string, reason: string) => Promise<void>;
  startConsultation: (appointmentId: string) => Promise<void>;
  endConsultation: (appointmentId: string) => Promise<void>;
  checkIn: (appointmentId: string) => Promise<void>;
  markNoShow: (appointmentId: string) => Promise<void>;
}

// Hook return type for actions
export interface UseAppointmentActionsReturn extends AppointmentActions {
  loading: boolean;
  error: AppointmentError | null;
}

// Component props
export interface AppointmentCardProps<T = BaseAppointment> {
  appointment: T;
  onPress?: (appointment: T) => void;
  onAction?: (action: string, appointment: T) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
}

export interface AppointmentListProps<T = BaseAppointment> {
  appointments: T[];
  loading?: boolean;
  onAppointmentPress?: (appointment: T) => void;
  onAppointmentAction?: (action: string, appointment: T) => void;
  showFilters?: boolean;
  filters?: AppointmentFilters;
  onFiltersChange?: (filters: AppointmentFilters) => void;
  variant?: 'list' | 'grid' | 'calendar';
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactNode;
  userRole?: UserRole;
}

export interface AppointmentFiltersProps {
  filters: AppointmentFilters;
  onFiltersChange: (filters: AppointmentFilters) => void;
  onReset: () => void;
  loading?: boolean;
  userRole?: UserRole;
}

export interface AppointmentStatsProps {
  stats: AppointmentStats;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
}

// Booking modal props
export interface AppointmentBookingModalProps {
  visible: boolean;
  onClose: () => void;
  doctorId?: string;
  selectedDate?: string;
  onBookingSuccess?: (appointment: PatientAppointment) => void;
  userRole?: UserRole;
}

// Doctor selection props
export interface DoctorSelectionProps {
  doctors: Doctor[];
  selectedDoctor?: Doctor;
  onSelectDoctor: (doctor: Doctor) => void;
  loading?: boolean;
  userRole?: UserRole;
}

// Platform-specific styling
export interface PlatformStyles {
  container: any;
  card: any;
  text: any;
  button: any;
  input: any;
}

// Utility types
export type AppointmentSortField = 'date' | 'time' | 'patientName' | 'doctorName' | 'status' | 'createdAt';
export type AppointmentSortOrder = 'asc' | 'desc';

export interface AppointmentSortOptions {
  field: AppointmentSortField;
  order: AppointmentSortOrder;
}

// Quick action types
export type QuickAction = 'book' | 'cancel' | 'reschedule' | 'checkin' | 'view' | 'approve' | 'reject' | 'start' | 'end';

export interface QuickActionConfig {
  type: QuickAction;
  label: string;
  icon: string;
  color: string;
  enabled: boolean;
  destructive?: boolean;
  requiresConfirmation?: boolean;
}

// Notification types
export interface AppointmentNotification {
  id: string;
  type: 'booking' | 'cancellation' | 'reschedule' | 'reminder' | 'approval';
  title: string;
  message: string;
  appointmentId: string;
  createdAt: string;
  read: boolean;
  userRole: UserRole;
}

// Search types
export interface AppointmentSearchResult {
  appointments: BaseAppointment[];
  total: number;
  query: string;
  filters: AppointmentFilters;
}

// Export utility functions
export const getAppointmentStatusColor = (status: AppointmentStatus): string => {
  const statusColors: Record<AppointmentStatus, string> = {
    [AppointmentStatus.SCHEDULED]: '#3B82F6',
    [AppointmentStatus.COMPLETED]: '#10B981',
    [AppointmentStatus.CANCELLED]: '#EF4444',
    [AppointmentStatus.NO_SHOW]: '#F59E0B',
    [AppointmentStatus.IN_PROGRESS]: '#8B5CF6',
    [AppointmentStatus.PENDING]: '#6B7280',
    [AppointmentStatus.APPROVED]: '#10B981',
    [AppointmentStatus.REJECTED]: '#EF4444',
    [AppointmentStatus.RESCHEDULED]: '#F59E0B',
    [AppointmentStatus.EXPIRED]: '#9CA3AF', // Gray for expired
  };

  return statusColors[status] || '#6B7280';
};

export const getAppointmentStatusLabel = (status: AppointmentStatus): string => {
  const statusLabels: Record<AppointmentStatus, string> = {
    [AppointmentStatus.SCHEDULED]: 'Scheduled',
    [AppointmentStatus.COMPLETED]: 'Completed',
    [AppointmentStatus.CANCELLED]: 'Cancelled',
    [AppointmentStatus.NO_SHOW]: 'No Show',
    [AppointmentStatus.IN_PROGRESS]: 'In Progress',
    [AppointmentStatus.PENDING]: 'Pending',
    [AppointmentStatus.APPROVED]: 'Approved',
    [AppointmentStatus.REJECTED]: 'Rejected',
    [AppointmentStatus.RESCHEDULED]: 'Rescheduled',
    [AppointmentStatus.EXPIRED]: 'Expired',
  };

  return statusLabels[status] || 'Unknown';
};

export const formatAppointmentDate = (date: string): string => {
  const appointmentDate = new Date(date);
  return appointmentDate.toLocaleDateString();
};

export const isAppointmentToday = (date: string): boolean => {
  const today = new Date().toISOString().split('T')[0];
  return date === today;
};

export const isAppointmentUpcoming = (date: string): boolean => {
  const appointmentDate = new Date(date);
  const now = new Date();
  return appointmentDate > now;
};

export const getAppointmentDuration = (startTime: string, endTime: string): number => {
  const start = new Date(`2000-01-01T${startTime}`);
  const end = new Date(`2000-01-01T${endTime}`);
  return (end.getTime() - start.getTime()) / (1000 * 60); // duration in minutes
};
