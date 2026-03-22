import axios from 'axios';
import { Platform } from 'react-native';
import { secureStorage } from '../../../utils/secureStorage';
import Constants from 'expo-constants';
import { getApiUrl } from '../../../utils/networkConfig';
import {
  BaseAppointment,
  DoctorAppointment,
  PatientAppointment,
  StaffAppointment,
  AppointmentStats,
  AppointmentFilters,
  DoctorAppointmentFilters,
  PatientAppointmentFilters,
  StaffAppointmentFilters,
  AppointmentStatus,
  AppointmentListResponse,
  AppointmentUpdateResponse,
  AppointmentFormData,
  AppointmentBookingData,
  DoctorAvailability,
  AppointmentError,
  Doctor,
  Patient,
  UserRole
} from '../types/appointment.types';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];

// Platform detection - use only locally here; do NOT export to avoid duplicate global definitions
const isWeb = Platform.OS === 'web';
const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Auth headers utility
const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
  
  if (!token) {
    // console.warn('getAuthHeaders - No access token found! User may not be authenticated.');
  }
  
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
};

// Error handling utility
const handleApiError = (error: any): AppointmentError => {
  if (error.response) {
    return {
      code: error.response.status.toString(),
      message: error.response.data?.message || 'An error occurred',
      field: error.response.data?.field,
      details: error.response.data,
    };
  } else if (error.request) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Network error - please check your connection',
    };
  } else {
    return {
      code: 'UNKNOWN_ERROR',
      message: error.message || 'An unexpected error occurred',
    };
  }
};

// Normalization utilities
const normalizeTimeToHms = (t?: string): string => {
  if (!t) return '';
  const timePart = t.includes('T') ? t.split('T')[1] : t;
  const onlyTime = timePart.replace(/Z$/, '').trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(onlyTime)) return onlyTime;
  if (/^\d{2}:\d{2}$/.test(onlyTime)) return `${onlyTime}:00`;
  const d = new Date(t);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return onlyTime;
};

const normalizeDateToYmd = (d?: string): string => {
  if (!d) return '';
  // Backend always returns dates as "YYYY-MM-DD"
  if (d.includes('T')) return d.split('T')[0];
  return d;
};

// Base API class for appointment operations
class AppointmentService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getApiUrl('');
  }

  // ========================================
  // DOCTOR ENDPOINTS (Read-only operations)
  // ========================================

  // Get doctor's appointments with filters and pagination
  async getDoctorAppointments(
    filters: DoctorAppointmentFilters = {}, 
    page = 1, 
    limit = 20
  ): Promise<AppointmentListResponse<DoctorAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get<AppointmentListResponse<DoctorAppointment>>(
        `${this.baseUrl}/doctor/appointments?${params.toString()}`,
        headers
      );

      return {
        ...response.data,
        appointments: response.data.appointments.map(this.normalizeDoctorAppointment),
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor's appointment statistics
  async getDoctorAppointmentStats(): Promise<AppointmentStats> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<AppointmentStats>(
        `${this.baseUrl}/doctor/appointments/stats`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get today's appointments for doctor
  async getTodaysDoctorAppointments(): Promise<DoctorAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: DoctorAppointment[] }>(
        `${this.baseUrl}/doctor/appointments/today`,
        headers
      );

      return response.data.appointments.map(this.normalizeDoctorAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get next appointment for doctor
  async getNextDoctorAppointment(): Promise<DoctorAppointment | null> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointment: DoctorAppointment | null }>(
        `${this.baseUrl}/doctor/appointments/next`,
        headers
      );

      return response.data.appointment ? this.normalizeDoctorAppointment(response.data.appointment) : null;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Doctor actions
  async startConsultation(appointmentId: string): Promise<AppointmentUpdateResponse<DoctorAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse<DoctorAppointment>>(
        `${this.baseUrl}/doctor/appointments/${appointmentId}/start-consultation`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  async endConsultation(appointmentId: string): Promise<AppointmentUpdateResponse<DoctorAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse<DoctorAppointment>>(
        `${this.baseUrl}/doctor/appointments/${appointmentId}/end-consultation`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  async addDoctorNotes(appointmentId: string, notes: string): Promise<AppointmentUpdateResponse<DoctorAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse<DoctorAppointment>>(
        `${this.baseUrl}/doctor/appointments/${appointmentId}/notes`,
        { notes },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  async markNoShow(appointmentId: string): Promise<AppointmentUpdateResponse<DoctorAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse<DoctorAppointment>>(
        `${this.baseUrl}/doctor/appointments/${appointmentId}/no-show`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // ========================================
  // PATIENT ENDPOINTS (Booking operations)
  // ========================================

  // Get patient's appointments with filters and pagination
  async getPatientAppointments(
    filters: PatientAppointmentFilters = {}, 
    page = 1, 
    limit = 20
  ): Promise<AppointmentListResponse<PatientAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', String(filters.status));
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      if (filters.showUpcoming !== undefined) params.append('showUpcoming', String(filters.showUpcoming));
      if (filters.showPast !== undefined) params.append('showPast', String(filters.showPast));
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const fullUrl = `${this.baseUrl}/patient/appointments?${params.toString()}`;

      const response = await axios.get<AppointmentListResponse<PatientAppointment>>(
        fullUrl,
        headers
      );

      return {
        ...response.data,
        appointments: response.data.appointments.map(this.normalizePatientAppointment),
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get patient's appointment statistics
  async getPatientAppointmentStats(filters: PatientAppointmentFilters = {}): Promise<AppointmentStats> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      
      const response = await axios.get<AppointmentStats>(
        `${this.baseUrl}/patient/appointments/stats?${params.toString()}`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Book new appointment
  async bookAppointment(appointmentData: AppointmentBookingData): Promise<AppointmentUpdateResponse<PatientAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse<PatientAppointment>>(
        `${this.baseUrl}/patient/appointments`,
        appointmentData,
        headers
      );

      if (response.data.appointment) {
        response.data.appointment = this.normalizePatientAppointment(response.data.appointment);
      }
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Staff: Create appointment (auto-approved)
  async staffCreateAppointment(payload: {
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
    // Legacy fields for backward compatibility
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    gender?: string;
    dateOfBirth?: string;
  }): Promise<AppointmentUpdateResponse<any>> {
    try {
      const headers = await getAuthHeaders();
      
      // Transform legacy fields to new format if needed
      const transformedPayload = {
        ...payload,
        // If target is SELF and we have legacy fields, map them to primary fields
        ...(payload.target === 'SELF' && payload.firstName && {
          primary_first_name: payload.firstName,
          primary_last_name: payload.lastName,
          primary_phone: payload.phone,
          primary_gender: payload.gender,
          primary_dob: payload.dateOfBirth,
          primary_address: payload.address,
        }),
        // If target is DEPENDENT and we have legacy fields, map them to dependent fields
        ...(payload.target === 'DEPENDENT' && payload.firstName && {
          dependent_first_name: payload.firstName,
          dependent_last_name: payload.lastName,
          dependent_phone: payload.phone,
          dependent_gender: payload.gender,
          dependent_dob: payload.dateOfBirth,
          dependent_address: payload.address,
        }),
      };
      
      const response = await axios.post<AppointmentUpdateResponse<any>>(
        `${this.baseUrl}/staff/appointments`,
        transformedPayload,
        headers
      );
      if (response.data.appointment) {
        response.data.appointment = this.normalizePatientAppointment(response.data.appointment);
      }
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Cancel appointment
  async cancelPatientAppointment(
    appointmentId: string, 
    reason?: string
  ): Promise<AppointmentUpdateResponse<PatientAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.delete<AppointmentUpdateResponse<PatientAppointment>>(
        `${this.baseUrl}/patient/appointments/${appointmentId}`,
        {
          ...headers,
          data: { reason }
        } as any
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Reschedule appointment
  async rescheduleAppointment(
    appointmentId: string,
    newDate: string,
    newTime: string
  ): Promise<AppointmentUpdateResponse<PatientAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse<PatientAppointment>>(
        `${this.baseUrl}/patient/appointments/${appointmentId}/reschedule`,
        { 
          appointmentDate: newDate,
          appointmentTime: newTime
        },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Check in to appointment
  async checkInToAppointment(appointmentId: string): Promise<AppointmentUpdateResponse<PatientAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse<PatientAppointment>>(
        `${this.baseUrl}/patient/appointments/${appointmentId}/check-in`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get available doctors for booking
  async getAvailableDoctors(): Promise<Doctor[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ doctors: Doctor[] }>(
        `${this.baseUrl}/patient/doctors`,
        headers
      );

      return response.data.doctors;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor availability for a specific date (simplified for date-only bookings)
  async getDoctorAvailabilityForDate(doctorId: string, date: string): Promise<DoctorAvailability> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<DoctorAvailability>(
        `${this.baseUrl}/patient/doctors/${doctorId}/availability?date=${date}`,
        headers
      );

      return response.data;
    } catch (error) {
      // For date-only bookings, assume doctor is available every day including weekends
      return {
        date,
        isAvailable: true
      };
    }
  }

  // ========================================
  // STAFF ENDPOINTS (Approval operations)
  // ========================================

  // Get staff appointments (all appointments for approval)
  async getStaffAppointments(
    filters: StaffAppointmentFilters = {}, 
    page = 1, 
    limit = 20
  ): Promise<AppointmentListResponse<StaffAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', String(filters.status));
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.approvalStatus) params.append('approvalStatus', filters.approvalStatus);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get<any>(
        `${this.baseUrl}/staff/appointments?${params.toString()}`,
        headers
      );

      // Handle both old format (array) and new format (AppointmentListResponse)
      if (Array.isArray(response.data)) {
        // Old format: just an array of appointments
        const appointments = response.data.map(this.normalizeStaffAppointment);
        const stats = {
          total: appointments.length,
          scheduled: appointments.filter(apt => apt.status === 'SCHEDULED').length,
          completed: appointments.filter(apt => apt.status === 'COMPLETED').length,
          cancelled: appointments.filter(apt => apt.status === 'CANCELLED').length,
          noShow: appointments.filter(apt => apt.status === 'NO_SHOW').length,
          inProgress: appointments.filter(apt => apt.status === 'IN_PROGRESS').length,
          pending: appointments.filter(apt => apt.status === 'PENDING').length,
          approved: appointments.filter(apt => apt.status === 'APPROVED').length,
          rejected: appointments.filter(apt => apt.status === 'REJECTED').length,
          expired: appointments.filter(apt => apt.status === 'EXPIRED').length,
          rescheduled: appointments.filter(apt => apt.status === 'RESCHEDULED').length,
          todayCount: appointments.filter(apt => {
            const today = new Date().toISOString().split('T')[0];
            return apt.appointmentDate === today;
          }).length,
          thisWeekCount: appointments.filter(apt => {
            const appointmentDate = new Date(apt.appointmentDate);
            const now = new Date();
            const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
            const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
            return appointmentDate >= weekStart && appointmentDate <= weekEnd;
          }).length,
        };

        return {
          appointments,
          stats,
          pagination: {
            page: 1,
            limit: appointments.length,
            total: appointments.length,
            totalPages: 1
          }
        };
      } else {
        // New format: AppointmentListResponse
        return {
          ...response.data,
          appointments: response.data.appointments.map(this.normalizeStaffAppointment),
        };
      }
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get staff appointment statistics with date filters
  async getStaffAppointmentStats(dateFrom?: string, dateTo?: string): Promise<AppointmentStats> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      
      const response = await axios.get<AppointmentStats>(
        `${this.baseUrl}/staff/appointments/stats?${params.toString()}`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get pending appointments for approval
  async getPendingAppointments(): Promise<StaffAppointment[]> {
    // Reuse the main staff appointments endpoint with a PENDING status filter.
    // This avoids relying on a dedicated "/staff/appointments/pending" route
    // that does not exist on the backend.
    const response = await this.getStaffAppointments({ status: 'PENDING' as any }, 1, 200);
    return response.appointments;
  }

  // Approve appointment
  async approveAppointment(
    appointmentId: string, 
    notes?: string
  ): Promise<AppointmentUpdateResponse<StaffAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `${this.baseUrl}/staff/appointments/${appointmentId}`,
        { status: 'APPROVED', notes },
        headers
      );

      // Auto-join to queue if appointment is for today
      const appointment = response.data.appointment;
      if (appointment && appointment.appointmentDate) {
        const appointmentDate = new Date(appointment.appointmentDate);
        const today = new Date();
        const isToday = appointmentDate.toDateString() === today.toDateString();
        
        if (isToday && appointment.doctor && appointment.doctor.userId) {
          try {
            // Import joinWalkInQueueAsStaff dynamically to avoid circular imports
            const { joinWalkInQueueAsStaff } = await import('../../shared_queueing/services/queue.service');
            
            // Determine the target type based on appointment data
            const isDependent = appointment.patient?.relationshipToUser && 
              appointment.patient.relationshipToUser.toUpperCase() !== 'SELF';
            const target = isDependent ? 'DEPENDENT' : 'SELF';
            
            // Prepare extra fields for dependent appointments
            let extraFields = {};
            if (target === 'DEPENDENT' && appointment.patient) {
              extraFields = {
                dependent_first_name: appointment.patient.firstName,
                dependent_last_name: appointment.patient.lastName,
                dependent_relationship: appointment.patient.relationshipToUser || 'SON',
              };
            }
            
            await joinWalkInQueueAsStaff(
              appointment.doctor.userId,
              appointment.patient?.email,
              appointment.reasonForVisit || 'Auto-joined from appointment approval',
              target,
              extraFields
            );
            
            console.log('Patient auto-joined to queue for today\'s approved appointment');
          } catch (error) {
            // Don't show error to user, just log it
            console.log('Auto-join failed during appointment approval:', error);
          }
        }
      }

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Reject appointment
  async rejectAppointment(
    appointmentId: string, 
    reason: string
  ): Promise<AppointmentUpdateResponse<StaffAppointment>> {
    try {
      console.log('🔍 appointmentService.rejectAppointment called:', { appointmentId, reason, baseUrl: this.baseUrl });
      const headers = await getAuthHeaders();
      console.log('🔍 Making PATCH request to:', `${this.baseUrl}/staff/appointments/${appointmentId}`);
      console.log('🔍 Request body:', { status: 'REJECTED', reason });
      
      const response = await axios.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `${this.baseUrl}/staff/appointments/${appointmentId}`,
        { status: 'REJECTED', reason },
        headers
      );

      console.log('🔍 Response received:', response.data);
      return response.data;
    } catch (error) {
      console.error('🔍 Error in rejectAppointment:', error);
      throw handleApiError(error);
    }
  }

  // Staff cancel appointment
  async cancelStaffAppointment(
    appointmentId: string, 
    reason?: string
  ): Promise<AppointmentUpdateResponse<StaffAppointment>> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `${this.baseUrl}/staff/appointments/${appointmentId}`,
        { status: 'CANCELLED', reason },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // ========================================
  // SHARED ENDPOINTS
  // ========================================

  // Get appointment details (works for all roles)
  async getAppointmentDetails(appointmentId: string, userRole: UserRole): Promise<BaseAppointment> {
    try {
      const headers = await getAuthHeaders();
      const endpoint = userRole === UserRole.DOCTOR ? 'doctor' : 
                      userRole === UserRole.PATIENT ? 'patient' : 'staff';
      
      const response = await axios.get<{ appointment: BaseAppointment }>(
        `${this.baseUrl}/${endpoint}/appointments/${appointmentId}`,
        headers
      );

      return response.data.appointment;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Search appointments (works for all roles)
  async searchAppointments(query: string, userRole: UserRole): Promise<BaseAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const endpoint = userRole === UserRole.DOCTOR ? 'doctor' : 
                      userRole === UserRole.PATIENT ? 'patient' : 'staff';
      
      const response = await axios.get<{ appointments: BaseAppointment[] }>(
        `${this.baseUrl}/${endpoint}/appointments/search?q=${encodeURIComponent(query)}`,
        headers
      );

      return response.data.appointments;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // ========================================
  // NORMALIZATION METHODS
  // ========================================

  private normalizeDoctorAppointment = (raw: any): DoctorAppointment => {
    const appointmentDate = normalizeDateToYmd(
      raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
    );

    const patientRaw = raw.patient || {
      id: raw.patientId || raw.patient_id || raw.userId || raw.user_id,
      userId: raw.patientId || raw.patient_id || raw.userId || raw.user_id,
      firstName: raw.patient_first_name || raw.first_name,
      lastName: raw.patient_last_name || raw.last_name,
      email: raw.patient_email || raw.email,
      phoneNumber: raw.patient_phone || raw.phone_number || raw.phone,
      profilePictureUrl: raw.patient_picture || raw.profile_picture_url,
      dateOfBirth: raw.patient_date_of_birth || raw.date_of_birth,
      gender: raw.patient_gender || raw.gender,
      address: raw.patient_address || raw.address,
      relationshipToUser: raw.patient_relationship_to_user || raw.relationship_to_user,
      primaryUserFirstName: raw.primary_user_first_name,
      primaryUserLastName: raw.primary_user_last_name,
      primaryUserEmail: raw.primary_user_email,
      primaryUserPhone: raw.primary_user_phone,
      primaryUserAddress: raw.primary_user_address,
      primaryUserDOB: raw.primary_user_dob,
      primaryUserGender: raw.primary_user_gender,
    };

    const patient: Patient = {
      id: patientRaw.id,
      userId: patientRaw.userId || patientRaw.id,
      firstName: patientRaw.firstName || patientRaw.first_name,
      lastName: patientRaw.lastName || patientRaw.last_name,
      email: patientRaw.email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url,
      dateOfBirth: patientRaw.dateOfBirth || patientRaw.date_of_birth,
      gender: patientRaw.gender,
      address: patientRaw.address,
      relationshipToUser: patientRaw.relationshipToUser,
      primaryUserFirstName: patientRaw.primaryUserFirstName,
      primaryUserLastName: patientRaw.primaryUserLastName,
      primaryUserEmail: patientRaw.primaryUserEmail,
      primaryUserPhone: patientRaw.primaryUserPhone,
      primaryUserAddress: patientRaw.primaryUserAddress,
      primaryUserDOB: patientRaw.primaryUserDOB,
      primaryUserGender: patientRaw.primaryUserGender,
    };

    return {
      id: raw.id,
      patient,
      appointmentDate,
      status: raw.status || raw.appointment_status || AppointmentStatus.SCHEDULED,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || raw.reason,
      notes: raw.notes,
      createdAt: raw.createdAt || raw.created_at,
      updatedAt: raw.updatedAt || raw.updated_at,
      queueNumber: raw.queueNumber ?? raw.queue_number,
      checkInTime: raw.checkInTime || raw.check_in_time,
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
    };
  };

  private normalizePatientAppointment = (raw: any): PatientAppointment => {
    const appointmentDate = normalizeDateToYmd(
      raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
    );

    const doctorRaw = raw.doctor || {
      id: raw.doctorId || raw.doctor_id || raw.userId || raw.user_id,
      userId: raw.doctorId || raw.doctor_id || raw.userId || raw.user_id,
      firstName: raw.doctor_first_name || raw.first_name,
      lastName: raw.doctor_last_name || raw.last_name,
      specialization: raw.doctor_specialization || raw.specialization,
      rating: raw.doctor_rating,
      consultationFee: raw.consultation_fee,
    };

    const doctor: Doctor = {
      id: doctorRaw.id,
      userId: doctorRaw.userId || doctorRaw.id,
      firstName: doctorRaw.firstName || doctorRaw.first_name,
      lastName: doctorRaw.lastName || doctorRaw.last_name,
      email: doctorRaw.email,
      specialization: doctorRaw.specialization,
      rating: doctorRaw.rating,
      consultationFee: doctorRaw.consultationFee || doctorRaw.consultation_fee,
      profilePictureUrl: doctorRaw.profilePictureUrl || doctorRaw.profile_picture_url,
    };

    return {
      id: raw.id,
      doctor,
      appointmentDate,
      status: raw.status || AppointmentStatus.SCHEDULED,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || raw.reason,
      notes: raw.notes,
      createdAt: raw.createdAt || raw.updatedAt || raw.created_at || raw.updated_at || new Date().toISOString(),
      updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString(),
      queueNumber: raw.queueNumber ?? raw.queue_number,
      checkInTime: raw.checkInTime || raw.check_in_time,
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      canCancel: raw.canCancel ?? raw.can_cancel,
      canReschedule: raw.canReschedule ?? raw.can_reschedule,
      canCheckIn: raw.canCheckIn ?? raw.can_check_in,
      patient: raw.patient ? {
        firstName: raw.patient.firstName || raw.patient.first_name || raw.patient_first_name,
        lastName: raw.patient.lastName || raw.patient.last_name || raw.patient_last_name,
        first_name: raw.patient.firstName || raw.patient.first_name || raw.patient_first_name,
        last_name: raw.patient.lastName || raw.patient.last_name || raw.patient_last_name,
        middle_name: raw.patient.middle_name || raw.patient.middleName,
        relationship_to_user: raw.patient.relationship_to_user || raw.patient.relationshipToUser || raw.patient_relationship_to_user || 'SELF',
        date_of_birth: raw.patient.date_of_birth || raw.patient.dateOfBirth || raw.patient_date_of_birth,
        gender: raw.patient.gender || raw.patient_gender,
        address: raw.patient.address || raw.address || raw.patient_address,
        primaryUserFirstName: raw.patient.primaryUserFirstName || raw.patient.primary_user_first_name || raw.primary_user_first_name,
        primaryUserLastName: raw.patient.primaryUserLastName || raw.patient.primary_user_last_name || raw.primary_user_last_name
      } as any : undefined,
    };
  };

  private normalizeStaffAppointment = (raw: any): StaffAppointment => {
    const appointmentDate = normalizeDateToYmd(
      raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
    );

    // Backend returns flat data with patient_* and doctor_* prefixes
    const patientRaw = raw.patient || {};
    const doctorRaw = raw.doctor || {};
    
    // Debug: Log primary patient data for dependents (remove in production)
    if (raw.patient_relationship_to_user && raw.patient_relationship_to_user !== 'SELF' && __DEV__) {
      console.log('🔍 DEBUG Primary Patient Data from Backend:', {
        primary_user_first_name: raw.primary_user_first_name,
        primary_user_last_name: raw.primary_user_last_name,
        primary_user_email: raw.primary_user_email,
        primary_user_phone: raw.primary_user_phone,
        primary_user_address: raw.primary_user_address,
        primary_user_dob: raw.primary_user_dob,
        primary_user_gender: raw.primary_user_gender,
        patient_email: raw.patient_email,
        patient_user_id: raw.patient_user_id,
        relationship: raw.patient_relationship_to_user,
      });
    }

    const patient: Patient = {
      id: patientRaw.id || raw.patient_id,
      userId: patientRaw.userId || patientRaw.user_id || raw.patient_user_id,
      firstName: patientRaw.firstName || patientRaw.first_name || raw.patient_first_name,
      lastName: patientRaw.lastName || patientRaw.last_name || raw.patient_last_name,
      email: patientRaw.email || raw.patient_email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number || raw.patient_phone,
      dateOfBirth: patientRaw.dateOfBirth || patientRaw.date_of_birth || raw.patient_date_of_birth,
      gender: patientRaw.gender || raw.patient_gender,
      address: patientRaw.address || raw.patient_address,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url || raw.patient_profile_picture_url,
      relationshipToUser: patientRaw.relationshipToUser || patientRaw.relationship_to_user || raw.patient_relationship_to_user,
      primaryUserFirstName: raw.primary_user_first_name || patientRaw.primaryUserFirstName,
      primaryUserLastName: raw.primary_user_last_name || patientRaw.primaryUserLastName,
      primaryUserEmail: raw.primary_user_email || patientRaw.primaryUserEmail,
      primaryUserPhone: raw.primary_user_phone || patientRaw.primaryUserPhone,
      primaryUserAddress: raw.primary_user_address || patientRaw.primaryUserAddress,
      primaryUserDOB: raw.primary_user_dob || patientRaw.primaryUserDOB,
      primaryUserGender: raw.primary_user_gender || patientRaw.primaryUserGender,
    };

    const doctor: Doctor = {
      id: doctorRaw.id || raw.doctor_id,
      userId: doctorRaw.userId || doctorRaw.user_id || raw.doctor_user_id,
      firstName: doctorRaw.firstName || doctorRaw.first_name || raw.doctor_first_name,
      lastName: doctorRaw.lastName || doctorRaw.last_name || raw.doctor_last_name,
      email: doctorRaw.email || raw.doctor_email,
      specialization: doctorRaw.specialization || raw.doctor_specialization,
      rating: doctorRaw.rating || raw.doctor_rating,
      consultationFee: doctorRaw.consultationFee || doctorRaw.consultation_fee || raw.doctor_consultation_fee,
      profilePictureUrl: doctorRaw.profilePictureUrl || doctorRaw.profile_picture_url || raw.doctor_profile_picture_url,
    };

    return {
      id: raw.id,
      patient,
      doctor,
      appointmentDate,
      status: raw.status || AppointmentStatus.PENDING,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || raw.reason,
      notes: raw.notes,
      createdAt: raw.createdAt || raw.created_at,
      updatedAt: raw.updatedAt || raw.updated_at,
      queueNumber: raw.queueNumber ?? raw.queue_number,
      checkInTime: raw.checkInTime || raw.check_in_time,
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      approvalNotes: raw.approvalNotes || raw.approval_notes,
      rejectionReason: raw.rejectionReason || raw.rejection_reason,
      approvedBy: raw.approvedBy || raw.approved_by,
      approvedAt: raw.approvedAt || raw.approved_at,
    };
  };
}

// Export singleton instance
export const appointmentService = new AppointmentService();

// Export individual functions for convenience
export const {
  // Doctor functions
  getDoctorAppointments,
  getDoctorAppointmentStats,
  getTodaysDoctorAppointments,
  getNextDoctorAppointment,
  startConsultation,
  endConsultation,
  addDoctorNotes,
  markNoShow,
  
  // Patient functions
  getPatientAppointments,
  getPatientAppointmentStats,
  bookAppointment,
  cancelPatientAppointment,
  rescheduleAppointment,
  checkInToAppointment,
  getAvailableDoctors,
  getDoctorAvailabilityForDate,
  
  // Staff functions
  getStaffAppointments,
  getPendingAppointments,
  approveAppointment,
  rejectAppointment,
  cancelStaffAppointment,
  
  // Shared functions
  getAppointmentDetails,
  searchAppointments,
} = appointmentService;

export { getAuthHeaders };
