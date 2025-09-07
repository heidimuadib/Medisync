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

// Patient information interface
export interface Patient {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
  address?: string;
  profilePictureUrl?: string;
}

// Doctor appointment interface
export interface DoctorAppointment {
  id: string;
  patient: Patient;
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
}

// Appointment filters
export interface AppointmentFilters {
  status?: AppointmentStatus;
  dateFrom?: string;
  dateTo?: string;
  patientName?: string;
  searchQuery?: string;
}

// Appointment actions
export interface AppointmentActions {
  updateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
  addNotes: (appointmentId: string, notes: string) => Promise<void>;
  startConsultation: (appointmentId: string) => Promise<void>;
  endConsultation: (appointmentId: string) => Promise<void>;
  markNoShow: (appointmentId: string) => Promise<void>;
  cancelAppointment: (appointmentId: string, reason?: string) => Promise<void>;
}

// Appointment statistics
export interface AppointmentStats {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  noShow: number;
  inProgress: number;
  todayCount: number;
  thisWeekCount: number;
}

// Time slot interface for scheduling
export interface TimeSlot {
  time: string; // HH:mm format
  available: boolean;
  appointmentId?: string;
}

// Schedule interface
export interface DoctorSchedule {
  dayOfWeek: number; // 0=Sunday, 1=Monday, etc.
  startTime: string; // HH:mm:ss
  endTime: string; // HH:mm:ss
  isActive: boolean;
}

// Appointment form data
export interface AppointmentFormData {
  patientId: string;
  appointmentDate: string;
  appointmentTime: string;
  reasonForVisit?: string;
  notes?: string;
}

// API response types
export interface AppointmentListResponse {
  appointments: DoctorAppointment[];
  stats: AppointmentStats;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AppointmentUpdateResponse {
  success: boolean;
  appointment: DoctorAppointment;
  message?: string;
}

// Error types
export interface AppointmentError {
  code: string;
  message: string;
  field?: string;
}

// Hook return types
export interface UseDoctorAppointmentsReturn {
  appointments: DoctorAppointment[];
  stats: AppointmentStats;
  loading: boolean;
  error: AppointmentError | null;
  filters: AppointmentFilters;
  setFilters: (filters: Partial<AppointmentFilters>) => void;
  refreshAppointments: () => Promise<void>;
  loadMoreAppointments: () => Promise<void>;
  hasMore: boolean;
}

export interface UseAppointmentActionsReturn extends AppointmentActions {
  loading: boolean;
  error: AppointmentError | null;
}

// Component props
export interface AppointmentCardProps {
  appointment: DoctorAppointment;
  onPress?: (appointment: DoctorAppointment) => void;
  onAction?: (action: string, appointment: DoctorAppointment) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

export interface AppointmentListProps {
  appointments: DoctorAppointment[];
  loading?: boolean;
  onAppointmentPress?: (appointment: DoctorAppointment) => void;
  onAppointmentAction?: (action: string, appointment: DoctorAppointment) => void;
  showFilters?: boolean;
  filters?: AppointmentFilters;
  onFiltersChange?: (filters: AppointmentFilters) => void;
  variant?: 'list' | 'grid' | 'calendar';
}

export interface AppointmentFiltersProps {
  filters: AppointmentFilters;
  onFiltersChange: (filters: AppointmentFilters) => void;
  onReset: () => void;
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
export type AppointmentSortField = 'date' | 'time' | 'patientName' | 'status' | 'createdAt';
export type AppointmentSortOrder = 'asc' | 'desc';

export interface AppointmentSortOptions {
  field: AppointmentSortField;
  order: AppointmentSortOrder;
}
