import { Platform } from 'react-native';

// Platform detection utility
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Appointment status enum matching backend
export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
  IN_PROGRESS = 'IN_PROGRESS'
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
}

// Patient appointment interface (from patient's perspective)
export interface PatientAppointment {
  id: string;
  doctor: Doctor;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm:ss
  status: AppointmentStatus;
  reasonForVisit?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  queueNumber?: number;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  canCancel?: boolean;
  canReschedule?: boolean;
  canCheckIn?: boolean;
}

// Appointment filters for patient view
export interface PatientAppointmentFilters {
  status?: AppointmentStatus;
  dateFrom?: string;
  dateTo?: string;
  doctorName?: string;
  searchQuery?: string;
  showUpcoming?: boolean;
  showPast?: boolean;
}

// Appointment actions available to patients
export interface PatientAppointmentActions {
  cancelAppointment: (appointmentId: string, reason?: string) => Promise<void>;
  rescheduleAppointment: (appointmentId: string, newDate: string, newTime: string) => Promise<void>;
  checkIn: (appointmentId: string) => Promise<void>;
  addNotes: (appointmentId: string, notes: string) => Promise<void>;
  bookNewAppointment: (appointmentData: AppointmentBookingData) => Promise<void>;
}

// Appointment statistics for patient dashboard
export interface PatientAppointmentStats {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  noShow: number;
  inProgress: number;
  todayCount: number;
  thisWeekCount: number;
  nextAppointment?: PatientAppointment;
}

// Time slot interface for booking
export interface TimeSlot {
  time: string; // HH:mm format
  available: boolean;
  appointmentId?: string;
}

// Doctor availability
export interface DoctorAvailability {
  date: string; // YYYY-MM-DD
  timeSlots: TimeSlot[];
  isAvailable: boolean;
}

// Appointment booking data
export interface AppointmentBookingData {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reasonForVisit?: string;
  notes?: string;
}

// API response types
export interface PatientAppointmentListResponse {
  appointments: PatientAppointment[];
  stats: PatientAppointmentStats;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PatientAppointmentUpdateResponse {
  success: boolean;
  appointment: PatientAppointment;
  message?: string;
}

// Error types
export interface PatientAppointmentError {
  code: string;
  message: string;
  field?: string;
}

// Hook return types
export interface UsePatientAppointmentsReturn {
  appointments: PatientAppointment[];
  stats: PatientAppointmentStats;
  loading: boolean;
  error: PatientAppointmentError | null;
  filters: PatientAppointmentFilters;
  setFilters: (filters: Partial<PatientAppointmentFilters>) => void;
  refreshAppointments: () => Promise<void>;
  loadMoreAppointments: () => Promise<void>;
  hasMore: boolean;
}

export interface UsePatientAppointmentActionsReturn extends PatientAppointmentActions {
  loading: boolean;
  error: PatientAppointmentError | null;
  cancelWithReason: (appointment: PatientAppointment) => void;
  addNotesWithInput: (appointment: PatientAppointment) => void;
  getAvailableActions: (appointment: PatientAppointment) => string[];
  showAppointmentDetails: (appointment: PatientAppointment) => void;
  confirmAction: (action: string, appointment: PatientAppointment) => void;
}

// Component props
export interface PatientAppointmentCardProps {
  appointment: PatientAppointment;
  onPress?: (appointment: PatientAppointment) => void;
  onAction?: (action: string, appointment: PatientAppointment) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

export interface PatientAppointmentListProps {
  appointments: PatientAppointment[];
  loading?: boolean;
  onAppointmentPress?: (appointment: PatientAppointment) => void;
  onAppointmentAction?: (action: string, appointment: PatientAppointment) => void;
  showFilters?: boolean;
  filters?: PatientAppointmentFilters;
  onFiltersChange?: (filters: PatientAppointmentFilters) => void;
  variant?: 'list' | 'grid' | 'calendar';
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  headerComponent?: React.ReactNode;
}

export interface PatientAppointmentFiltersProps {
  filters: PatientAppointmentFilters;
  onFiltersChange: (filters: PatientAppointmentFilters) => void;
  onReset: () => void;
  loading?: boolean;
}

export interface PatientAppointmentStatsProps {
  stats: PatientAppointmentStats;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

// Booking modal props
export interface AppointmentBookingModalProps {
  visible: boolean;
  onClose: () => void;
  doctorId?: string;
  selectedDate?: string;
  onBookingSuccess?: (appointment: PatientAppointment) => void;
}

// Doctor selection props
export interface DoctorSelectionProps {
  doctors: Doctor[];
  selectedDoctor?: Doctor;
  onSelectDoctor: (doctor: Doctor) => void;
  loading?: boolean;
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
export type PatientAppointmentSortField = 'date' | 'time' | 'doctorName' | 'status' | 'createdAt';
export type PatientAppointmentSortOrder = 'asc' | 'desc';

export interface PatientAppointmentSortOptions {
  field: PatientAppointmentSortField;
  order: PatientAppointmentSortOrder;
}

// Quick action types
export type QuickAction = 'book' | 'cancel' | 'reschedule' | 'checkin' | 'view';

export interface QuickActionConfig {
  type: QuickAction;
  label: string;
  icon: string;
  color: string;
  enabled: boolean;
}

