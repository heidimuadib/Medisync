import axios from 'axios';
import { Platform } from 'react-native';
import { secureStorage } from '../../../../utils/secureStorage';
import Constants from 'expo-constants';
import { getApiUrl } from '../../../../utils/networkConfig';
import {
  DoctorAppointment,
  AppointmentStats,
  AppointmentFilters,
  AppointmentStatus,
  AppointmentListResponse,
  AppointmentUpdateResponse,
  AppointmentFormData,
  DoctorSchedule,
  TimeSlot,
  AppointmentError
} from './types';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];

// Platform detection
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Auth headers utility
const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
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

// Normalize incoming appointment payloads to match DoctorAppointment shape
const normalizeTimeToHms = (t?: string): string => {
  if (!t) return '';
  // Extract time portion if a datetime was provided
  const timePart = t.includes('T') ? t.split('T')[1] : t;
  const onlyTime = timePart.replace(/Z$/, '').trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(onlyTime)) return onlyTime;
  if (/^\d{2}:\d{2}$/.test(onlyTime)) return `${onlyTime}:00`;
  // Try to parse as date and reformat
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
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  // If a datetime was provided, take the date part
  if (d.includes('T')) return d.split('T')[0];
  const nd = new Date(d);
  if (!isNaN(nd.getTime())) {
    const yyyy = nd.getFullYear();
    const mm = String(nd.getMonth() + 1).padStart(2, '0');
    const dd = String(nd.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return d;
};

const normalizeAppointment = (raw: any): DoctorAppointment => {
  const appointmentDate = normalizeDateToYmd(
    raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
  );
  const appointmentTime = normalizeTimeToHms(
    raw.appointmentTime || raw.appointment_time || raw.time || raw.appointment_at
  );

  // Patient info mapping
  const patientRaw = raw.patient || {
    id: raw.patientId || raw.patient_id || raw.userId || raw.user_id,
    first_name: raw.patient_first_name || raw.first_name,
    last_name: raw.patient_last_name || raw.last_name,
    email: raw.patient_email || raw.email,
    phone_number: raw.patient_phone || raw.phone_number || raw.phone,
    profilePictureUrl: raw.patient_picture || raw.profile_picture_url,
  };

  const patient = {
    id: patientRaw.id,
    first_name: patientRaw.first_name,
    last_name: patientRaw.last_name,
    email: patientRaw.email,
    phone_number: patientRaw.phone_number,
    profilePictureUrl: patientRaw.profilePictureUrl,
  } as any;

  return {
    id: raw.id,
    patient,
    appointmentDate,
    appointmentTime,
    status: raw.status || raw.appointment_status,
    reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || raw.reason,
    notes: raw.notes,
    createdAt: raw.createdAt || raw.created_at,
    updatedAt: raw.updatedAt || raw.updated_at,
    queueNumber: raw.queueNumber ?? raw.queue_number,
    checkInTime: raw.checkInTime || raw.check_in_time,
    consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
    consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
  } as DoctorAppointment;
};

// Base API class for appointment operations
class AppointmentService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getApiUrl('/doctor');
  }

  // Get doctor's appointments with filters and pagination
  async getAppointments(filters: AppointmentFilters = {}, page = 1, limit = 20): Promise<AppointmentListResponse> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      // Add filters to query params
      if (filters.status) params.append('status', filters.status);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get<AppointmentListResponse>(
        `${this.baseUrl}/appointments?${params.toString()}`,
        headers
      );

      // Normalize all appointments in response so UI is consistent with patient side
      const normalized = {
        ...response.data,
        appointments: (response.data.appointments || []).map(normalizeAppointment),
      } as AppointmentListResponse;

      return normalized;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointment statistics
  async getAppointmentStats(): Promise<AppointmentStats> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<AppointmentStats>(
        `${this.baseUrl}/appointments/stats`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get today's appointments
  async getTodaysAppointments(): Promise<DoctorAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const today = new Date().toISOString().split('T')[0];
      
      const response = await axios.get<{ appointments: DoctorAppointment[] }>(
        `${this.baseUrl}/appointments/today`,
        headers
      );

      return (response.data.appointments || []).map(normalizeAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get upcoming appointments (next 7 days)
  async getUpcomingAppointments(): Promise<DoctorAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: DoctorAppointment[] }>(
        `${this.baseUrl}/appointments/upcoming`,
        headers
      );

      return (response.data.appointments || []).map(normalizeAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Update appointment status
  async updateAppointmentStatus(
    appointmentId: string, 
    status: AppointmentStatus
  ): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/status`,
        { status },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Add notes to appointment
  async addAppointmentNotes(
    appointmentId: string, 
    notes: string
  ): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/notes`,
        { notes },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Start consultation
  async startConsultation(appointmentId: string): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/start-consultation`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // End consultation
  async endConsultation(appointmentId: string): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/end-consultation`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Mark patient as no-show
  async markNoShow(appointmentId: string): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/no-show`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Cancel appointment
  async cancelAppointment(
    appointmentId: string, 
    reason?: string
  ): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/cancel`,
        { reason },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor's schedule
  async getDoctorSchedule(): Promise<DoctorSchedule[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ schedule: DoctorSchedule[] }>(
        `${this.baseUrl}/schedule`,
        headers
      );

      return response.data.schedule;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Update doctor's schedule
  async updateDoctorSchedule(schedule: DoctorSchedule[]): Promise<{ success: boolean }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.put<{ success: boolean }>(
        `${this.baseUrl}/schedule`,
        { schedule },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get available time slots for a specific date
  async getAvailableTimeSlots(date: string): Promise<TimeSlot[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ timeSlots: TimeSlot[] }>(
        `${this.baseUrl}/appointments/available-slots?date=${date}`,
        headers
      );

      return response.data.timeSlots;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Create new appointment (for rescheduling or special cases)
  async createAppointment(appointmentData: AppointmentFormData): Promise<AppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<AppointmentUpdateResponse>(
        `${this.baseUrl}/appointments`,
        appointmentData,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointment details
  async getAppointmentDetails(appointmentId: string): Promise<DoctorAppointment> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointment: DoctorAppointment }>(
        `${this.baseUrl}/appointments/${appointmentId}`,
        headers
      );

      return normalizeAppointment(response.data.appointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Search appointments
  async searchAppointments(query: string): Promise<DoctorAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: DoctorAppointment[] }>(
        `${this.baseUrl}/appointments/search?q=${encodeURIComponent(query)}`,
        headers
      );

      return (response.data.appointments || []).map(normalizeAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }
}

// Export singleton instance
export const appointmentService = new AppointmentService();

// Export individual functions for convenience
export const {
  getAppointments,
  getAppointmentStats,
  getTodaysAppointments,
  getUpcomingAppointments,
  updateAppointmentStatus,
  addAppointmentNotes,
  startConsultation,
  endConsultation,
  markNoShow,
  cancelAppointment,
  getDoctorSchedule,
  updateDoctorSchedule,
  getAvailableTimeSlots,
  createAppointment,
  getAppointmentDetails,
  searchAppointments,
} = appointmentService;
