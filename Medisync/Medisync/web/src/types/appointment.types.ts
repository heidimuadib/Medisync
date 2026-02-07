// Shared appointment types for web app
// These mirror the mobile app types to ensure consistency across platforms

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
}

export enum UserRole {
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
  STAFF = 'STAFF',
}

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
}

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
  clinic?: string;
  address?: string;
  qualifications?: string[];
  languages?: string[];
}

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

export interface StaffAppointment extends BaseAppointment {
  patient: Patient;
  doctor: Doctor;
  approvalNotes?: string;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
}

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
  todayCount: number;
  thisWeekCount: number;
}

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

export interface AppointmentError {
  code: string;
  message: string;
  field?: string;
  details?: any;
}

// Staff appointment creation payload (matches mobile app structure)
export interface StaffAppointmentCreationPayload {
  patientEmail: string;
  target: 'SELF' | 'DEPENDENT';
  // Primary info (for both SELF and DEPENDENT flows)
  primary_first_name?: string;
  primary_last_name?: string;
  primary_phone?: string;
  primary_gender?: string;
  primary_dob?: string;
  primary_address?: string;
  // Dependent info (only for DEPENDENT flow)
  dependent_first_name?: string;
  dependent_last_name?: string;
  dependent_gender?: string;
  dependent_dob?: string;
  dependent_relationship?: string;
  dependent_phone?: string;
  dependent_address?: string;
  // Appointment info
  doctorUserId?: string;
  doctorId?: string;
  appointmentDate: string;
  reasonForVisit?: string;
}

