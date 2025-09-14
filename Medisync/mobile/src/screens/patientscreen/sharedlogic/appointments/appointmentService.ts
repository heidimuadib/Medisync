import axios from 'axios';
import { Platform } from 'react-native';
import { secureStorage } from '../../../../utils/secureStorage';
import Constants from 'expo-constants';
import { getApiUrl } from '../../../../utils/networkConfig';
import {
  PatientAppointment,
  PatientAppointmentStats,
  PatientAppointmentFilters,
  AppointmentStatus,
  PatientAppointmentListResponse,
  PatientAppointmentUpdateResponse,
  AppointmentBookingData,
  DoctorAvailability,
  TimeSlot,
  PatientAppointmentError,
  Doctor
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
const handleApiError = (error: any): PatientAppointmentError => {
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

// Normalizers mirroring doctor side so formats align with what UI expects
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
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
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

const normalizePatientAppointment = (raw: any): PatientAppointment => {
  if (!raw || typeof raw !== 'object') {
    return {
      id: String(raw?.id || ''),
      doctor: {},
      appointmentDate: '',
      appointmentTime: '',
      status: (raw as any)?.status,
      reasonForVisit: undefined,
      notes: undefined,
      createdAt: '',
      updatedAt: '',
      queueNumber: undefined,
      checkInTime: undefined,
      consultationStartTime: undefined,
      consultationEndTime: undefined,
      canCancel: undefined,
      canReschedule: undefined,
      canCheckIn: undefined,
    } as any;
  }

  let appointmentDate = normalizeDateToYmd(
    raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
  );
  // Handle backend that encodes date + time in one field like "Fri Sep 12 2025 ... 09:30:00"
  const rawTimeCandidate = raw.appointmentTime || raw.appointment_time || raw.time || raw.appointment_at;
  let appointmentTime = normalizeTimeToHms(rawTimeCandidate);
  if (typeof rawTimeCandidate === 'string') {
    // Extract the last hh:mm(:ss) occurrence; ignore timezone like +0800
    const matches = rawTimeCandidate.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g);
    if ((!appointmentTime || appointmentTime === '00:00:00') && matches && matches.length > 0) {
      appointmentTime = normalizeTimeToHms(matches[matches.length - 1]);
    }
    if (!appointmentDate) {
      // Try to extract a human-readable date like "Fri Sep 12 2025" then format
      const dateMatch = rawTimeCandidate.match(/\b([A-Za-z]{3})\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\b/);
      if (dateMatch) {
        const monthMap: any = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
        const m = monthMap[dateMatch[2]];
        const d = parseInt(dateMatch[3], 10);
        const y = parseInt(dateMatch[4], 10);
        if (!Number.isNaN(m) && !Number.isNaN(d) && !Number.isNaN(y)) {
          const dt = new Date(y, m, d);
          const yyyy = dt.getFullYear();
          const mm = String(dt.getMonth() + 1).padStart(2, '0');
          const dd = String(dt.getDate()).padStart(2, '0');
          appointmentDate = `${yyyy}-${mm}-${dd}`;
        }
      }
      if (!appointmentDate) {
        const parsed = new Date(rawTimeCandidate);
        if (!isNaN(parsed.getTime())) {
          const yyyy = parsed.getFullYear();
          const mm = String(parsed.getMonth() + 1).padStart(2, '0');
          const dd = String(parsed.getDate()).padStart(2, '0');
          appointmentDate = `${yyyy}-${mm}-${dd}`;
        }
      }
    }
  }

  const doctorRaw = raw.doctor || {
    id: raw.doctorId || raw.doctor_id || raw.userId || raw.user_id,
    first_name: raw.doctor_first_name || raw.first_name || extractName(raw.doctorName).firstName,
    last_name: raw.doctor_last_name || raw.last_name || extractName(raw.doctorName).lastName,
    specialization: raw.doctor_specialization || raw.specialization,
    rating: raw.doctor_rating,
    consultationFee: raw.consultation_fee,
  };

  return {
    id: raw.id,
    doctor: doctorRaw,
    appointmentDate,
    appointmentTime,
    status: raw.status || 'SCHEDULED',
    reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || raw.reason || raw.appointmentReason,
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
  } as PatientAppointment;
};

function extractName(full?: string): { firstName?: string; lastName?: string } {
  if (!full || typeof full !== 'string') return {};
  const cleaned = full.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0] };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

// Base API class for patient appointment operations
class PatientAppointmentService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getApiUrl('/patient');
  }

  // Get patient's appointments with filters and pagination
  async getAppointments(filters: PatientAppointmentFilters = {}, page = 1, limit = 20): Promise<PatientAppointmentListResponse> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      // Add filters to query params
      if (filters.status) params.append('status', filters.status);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      // If neither upcoming nor past explicitly set, default to upcoming=true to avoid empty server defaults
      const hasUpcomingFlag = filters.showUpcoming !== undefined;
      const hasPastFlag = filters.showPast !== undefined;
      if (hasUpcomingFlag) params.append('showUpcoming', String(filters.showUpcoming));
      if (hasPastFlag) params.append('showPast', String(filters.showPast));
      if (!hasUpcomingFlag && !hasPastFlag) params.append('showUpcoming', 'true');
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const url = `${this.baseUrl}/appointments?${params.toString()}`;
      const response = await axios.get<PatientAppointmentListResponse>(
        url,
        headers
      );

      // Some backends may return a bare array instead of a wrapped object
      let normalized: PatientAppointmentListResponse;
      if (Array.isArray(response.data)) {
        normalized = {
          appointments: (response.data as any[]).map(normalizePatientAppointment),
          stats: {
            total: (response.data as any[]).length,
            upcoming: 0,
            completed: 0,
            cancelled: 0,
            noShow: 0,
            inProgress: 0,
            todayCount: 0,
            thisWeekCount: 0,
          },
          pagination: undefined,
        } as PatientAppointmentListResponse;
      } else {
        normalized = {
          ...(response.data as any),
          appointments: ((response.data as any).appointments || []).map(normalizePatientAppointment),
        } as PatientAppointmentListResponse;
      }

      try {
        if (!normalized.appointments || normalized.appointments.length === 0) {
          console.log('[patientService.getAppointments] URL', url, 'returned 0 appointments. Raw:', JSON.stringify(response.data).slice(0, 400));
        }
      } catch {}

      return normalized;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointment statistics
  async getAppointmentStats(): Promise<PatientAppointmentStats> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<PatientAppointmentStats>(
        `${this.baseUrl}/appointments/stats`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get today's appointments
  async getTodaysAppointments(): Promise<PatientAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: PatientAppointment[] }>(
        `${this.baseUrl}/appointments/today`,
        headers
      );

      return (response.data.appointments || []).map(normalizePatientAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get upcoming appointments (next 7 days)
  async getUpcomingAppointments(): Promise<PatientAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: PatientAppointment[] }>(
        `${this.baseUrl}/appointments/upcoming`,
        headers
      );

      return (response.data.appointments || []).map(normalizePatientAppointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get next appointment
  async getNextAppointment(): Promise<PatientAppointment | null> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointment: PatientAppointment | null }>(
        `${this.baseUrl}/appointments/next`,
        headers
      );

      return response.data.appointment ? normalizePatientAppointment(response.data.appointment) : null;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Book new appointment
  async bookAppointment(appointmentData: AppointmentBookingData): Promise<PatientAppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<PatientAppointmentUpdateResponse>(
        `${this.baseUrl}/appointments`,
        appointmentData,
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
  ): Promise<PatientAppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.delete<PatientAppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}`,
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
  ): Promise<PatientAppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<PatientAppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/reschedule`,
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
  async checkInToAppointment(appointmentId: string): Promise<PatientAppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post<PatientAppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/check-in`,
        {},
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
  ): Promise<PatientAppointmentUpdateResponse> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.patch<PatientAppointmentUpdateResponse>(
        `${this.baseUrl}/appointments/${appointmentId}/notes`,
        { notes },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointment details
  async getAppointmentDetails(appointmentId: string): Promise<PatientAppointment> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointment: PatientAppointment }>(
        `${this.baseUrl}/appointments/${appointmentId}`,
        headers
      );

      return normalizePatientAppointment(response.data.appointment);
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get available doctors
  async getAvailableDoctors(): Promise<Doctor[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ doctors: Doctor[] }>(
        `${this.baseUrl}/doctors`,
        headers
      );

      return response.data.doctors;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor availability for a specific date
  async getDoctorAvailabilityForDate(doctorId: string, date: string): Promise<DoctorAvailability> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<DoctorAvailability>(
        `${this.baseUrl}/doctors/${doctorId}/availability?date=${date}`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get available time slots for a doctor on a specific date
  async getAvailableTimeSlots(doctorId: string, date: string): Promise<TimeSlot[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ slots: string[] }>(
        `${this.baseUrl}/doctors/${doctorId}/time-slots?date=${date}`,
        headers
      );

      // Convert string array to TimeSlot array
      return response.data.slots.map(time => ({
        time,
        available: true
      }));
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor availability for a date range
  async getDoctorAvailability(doctorId: string, startDate: string, endDate: string): Promise<{ date: string; isAvailable: boolean }[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ date: string; isAvailable: boolean }[]>(
        `${this.baseUrl}/doctors/${doctorId}/availability?startDate=${startDate}&endDate=${endDate}`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Search appointments
  async searchAppointments(query: string): Promise<PatientAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: PatientAppointment[] }>(
        `${this.baseUrl}/appointments/search?q=${encodeURIComponent(query)}`,
        headers
      );

      return response.data.appointments;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointment history
  async getAppointmentHistory(limit = 50): Promise<PatientAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: PatientAppointment[] }>(
        `${this.baseUrl}/appointments/history?limit=${limit}`,
        headers
      );

      return response.data.appointments;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get appointments by status
  async getAppointmentsByStatus(status: AppointmentStatus): Promise<PatientAppointment[]> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get<{ appointments: PatientAppointment[] }>(
        `${this.baseUrl}/appointments/status/${status}`,
        headers
      );

      return response.data.appointments;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Get doctor exception dates for a given month
  async getDoctorExceptionDates(doctorId: string, month: string): Promise<string[]> {
    try {
      const headers = await getAuthHeaders();
      // Parse the month string (format: "YYYY-MM") to get year and month
      const [year, monthNum] = month.split('-');
      const response = await axios.get<string[]>(
        `${this.baseUrl}/doctors/${doctorId}/exceptions?year=${year}&month=${monthNum}`,
        headers
      );
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }
}

// Export singleton instance
export const patientAppointmentService = new PatientAppointmentService();

// Export individual functions for convenience
export const {
  getAppointments,
  getAppointmentStats,
  getTodaysAppointments,
  getUpcomingAppointments,
  getNextAppointment,
  bookAppointment,
  cancelAppointment,
  rescheduleAppointment,
  checkInToAppointment,
  addAppointmentNotes,
  getAppointmentDetails,
  getAvailableDoctors,
  getDoctorAvailabilityForDate,
  getAvailableTimeSlots,
  searchAppointments,
  getAppointmentHistory,
  getAppointmentsByStatus,
  getDoctorExceptionDates,
} = patientAppointmentService;

