import axios from 'axios';
import { Platform } from 'react-native';
import { secureStorage } from '../../../utils/secureStorage';
import Constants from 'expo-constants';
import { getApiUrl } from '../../../utils/networkConfig';
import {
  BaseQueueEntry,
  DoctorQueueEntry,
  PatientQueueEntry,
  StaffQueueEntry,
  QueueStats,
  DoctorQueueStats,
  PatientQueueStats,
  StaffQueueStats,
  QueueFilters,
  DoctorQueueFilters,
  PatientQueueFilters,
  StaffQueueFilters,
  QueueStatus,
  QueueType,
  QueueError,
  Doctor,
  Patient,
  UserRole
} from '../types/queue.types';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];

// Platform detection
const isWeb = Platform.OS === 'web';
const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Auth headers utility
const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
  
  if (!token) {
    console.warn('getAuthHeaders - No access token found! User may not be authenticated.');
  }
  
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
};

// Error handling utility
const handleApiError = (error: any): QueueError => {
  if (error.response) {
    const errorData = error.response.data;
    
    // Handle specific authentication errors
    if (errorData?.code === 'USER_NOT_FOUND' || errorData?.message?.includes('User session invalid')) {
      // This means the user account was deleted but the JWT is still valid
      // The component will handle the logout - we just need to pass the error through
      console.error('User session invalid - user account no longer exists');
    }
    
    return {
      code: error.response.status.toString(),
      message: errorData?.message || 'An error occurred',
      field: errorData?.field,
      details: errorData,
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
const normalizeTimeToIso = (t?: string): string => {
  if (!t) return new Date().toISOString();
  if (t.includes('T')) return t;
  try {
    return new Date(t).toISOString();
  } catch {
    return new Date().toISOString();
  }
};

// Base API class for queue operations
class QueueService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getApiUrl('');
  }

  // ========================================
  // DOCTOR ENDPOINTS
  // ========================================

  // Get doctor's queue with filters and pagination
  async getDoctorQueue(
    filters: DoctorQueueFilters = {}, 
    page = 1, 
    limit = 20
  ): Promise<{ queue: DoctorQueueEntry[]; stats: DoctorQueueStats; pagination?: any }> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      if (filters.showOnlyWaiting) params.append('showOnlyWaiting', String(filters.showOnlyWaiting));
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get(
        `${this.baseUrl}/doctor/queue?${params.toString()}`,
        headers
      );

      return {
        queue: response.data.queue?.map(this.normalizeDoctorQueueEntry) || [],
        stats: this.normalizeDoctorQueueStats(response.data.stats || {}),
        pagination: response.data.pagination,
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Call next patient
  async callNextPatient(): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/doctor/queue/call-next`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Mark patient as finished
  async markPatientAsFinished(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/doctor/queue/${queueEntryId}/mark-finished`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Skip patient
  async skipPatient(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/doctor/queue/${queueEntryId}/skip`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // ========================================
  // PATIENT ENDPOINTS
  // ========================================

  // Get patient's queue status
  async getPatientQueueStatus(): Promise<any> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get(
        `${this.baseUrl}/queue/patient/status`,
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Join walk-in queue
  async joinWalkInQueue(doctorId: string, reasonForVisit?: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const url = `${this.baseUrl}/queue/patient/walk-in`;
      const requestData = {
        doctorUserId: doctorId,
        reasonForVisit,
      };
      
      console.log('QueueService: joinWalkInQueue - URL:', url);
      console.log('QueueService: joinWalkInQueue - Request data:', requestData);
      console.log('QueueService: joinWalkInQueue - Headers:', headers);
      
      const response = await axios.post(url, requestData, headers);

      console.log('QueueService: joinWalkInQueue - Response:', response.data);
      
      // Backend returns { message: 'Successfully joined walk-in queue', queueEntry }
      // Convert to expected format
      return {
        success: true,
        message: response.data.message || 'Successfully joined queue'
      };
    } catch (error) {
      console.error('QueueService: joinWalkInQueue - Error:', error);
      throw handleApiError(error);
    }
  }

  // Leave queue
  async leaveQueue(): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/patient/leave`,
        {},
        headers
      );

      // Backend returns { message: 'Successfully left queue' }
      // Convert to expected format
      return {
        success: true,
        message: response.data.message || 'Successfully left queue'
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Confirm ready for consultation
  async confirmReady(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/patient/confirm-ready`,
        { queueEntryId },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }


  // ========================================
  // STAFF ENDPOINTS
  // ========================================

  // Get staff queue (all queues for management)
  async getStaffQueue(
    filters: StaffQueueFilters = {}, 
    page = 1, 
    limit = 20
  ): Promise<{ queue: StaffQueueEntry[]; stats: StaffQueueStats; pagination?: any }> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      if (filters.showPendingOnly) params.append('showPendingOnly', String(filters.showPendingOnly));
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await axios.get(
        `${this.baseUrl}/queue/staff/queue?${params.toString()}`,
        headers
      );

      return {
        queue: response.data.queue?.map(this.normalizeStaffQueueEntry) || [],
        stats: this.normalizeStaffQueueStats(response.data.stats || {}),
        pagination: response.data.pagination,
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Approve queue entry
  async approveQueueEntry(queueEntryId: string, notes?: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/staff/queue/${queueEntryId}/approve`,
        { notes },
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Reject queue entry
  async rejectQueueEntry(queueEntryId: string, reason: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/staff/queue/${queueEntryId}/reject`,
        { reason },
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

  // Get queue details (works for all roles)
  async getQueueDetails(queueEntryId: string, userRole: UserRole): Promise<BaseQueueEntry> {
    try {
      const headers = await getAuthHeaders();
      const endpoint = userRole === UserRole.DOCTOR ? 'doctor' : 
                      userRole === UserRole.PATIENT ? 'patient' : 'staff';
      
      const response = await axios.get(
        `${this.baseUrl}/${endpoint}/queue/${queueEntryId}`,
        headers
      );

      return response.data.queueEntry;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Search queue entries (works for all roles)
  async searchQueueEntries(query: string, userRole: UserRole): Promise<BaseQueueEntry[]> {
    try {
      const headers = await getAuthHeaders();
      const endpoint = userRole === UserRole.DOCTOR ? 'doctor' : 
                      userRole === UserRole.PATIENT ? 'patient' : 'staff';
      
      const response = await axios.get(
        `${this.baseUrl}/${endpoint}/queue/search?q=${encodeURIComponent(query)}`,
        headers
      );

      return response.data.queueEntries || [];
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // ========================================
  // NORMALIZATION METHODS
  // ========================================

  private normalizeDoctorQueueEntry = (raw: any): DoctorQueueEntry => {
    const patientRaw = raw.patient || {
      id: raw.patientId || raw.patient_id,
      userId: raw.patientId || raw.patient_id,
      firstName: raw.patient_first_name || raw.first_name,
      lastName: raw.patient_last_name || raw.last_name,
      email: raw.patient_email || raw.email,
      phoneNumber: raw.patient_phone || raw.phone_number,
      profilePictureUrl: raw.patient_picture || raw.profile_picture_url,
    };

    const patient: Patient = {
      id: patientRaw.id,
      userId: patientRaw.userId || patientRaw.id,
      firstName: patientRaw.firstName || patientRaw.first_name,
      lastName: patientRaw.lastName || patientRaw.last_name,
      email: patientRaw.email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url,
    };

    return {
      id: raw.id,
      queueNumber: raw.queueNumber ?? raw.queue_number,
      status: raw.status || QueueStatus.WAITING,
      type: raw.type || raw.queue_type || QueueType.WALK_IN,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit,
      checkInTime: normalizeTimeToIso(raw.checkInTime || raw.check_in_time),
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      createdAt: raw.createdAt || raw.created_at,
      updatedAt: raw.updatedAt || raw.updated_at,
      appointmentId: raw.appointmentId || raw.appointment_id,
      patient,
      doctorId: raw.doctorId || raw.doctor_id,
    };
  };

  private normalizePatientQueueEntry = (raw: any): PatientQueueEntry => {
    const doctorRaw = raw.doctor || {
      id: raw.doctorId || raw.doctor_id,
      userId: raw.doctorId || raw.doctor_id,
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
      queueNumber: raw.queueNumber ?? raw.queue_number,
      status: raw.status || QueueStatus.WAITING,
      type: raw.type || raw.queue_type || QueueType.WALK_IN,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit,
      checkInTime: normalizeTimeToIso(raw.checkInTime || raw.check_in_time),
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      createdAt: raw.createdAt || raw.created_at,
      updatedAt: raw.updatedAt || raw.updated_at,
      appointmentId: raw.appointmentId || raw.appointment_id,
      doctor,
      patientId: raw.patientId || raw.patient_id,
      peopleAhead: raw.peopleAhead || raw.people_ahead,
      etaMinutes: raw.etaMinutes || raw.eta_minutes,
      isNext: raw.isNext || raw.is_next,
    };
  };

  private normalizeStaffQueueEntry = (raw: any): StaffQueueEntry => {
    const patientRaw = raw.patient || {};
    const doctorRaw = raw.doctor || {};

    const patient: Patient = {
      id: patientRaw.id,
      userId: patientRaw.userId || patientRaw.id,
      firstName: patientRaw.firstName || patientRaw.first_name,
      lastName: patientRaw.lastName || patientRaw.last_name,
      email: patientRaw.email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url,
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
      queueNumber: raw.queueNumber ?? raw.queue_number,
      status: raw.status || QueueStatus.WAITING,
      type: raw.type || raw.queue_type || QueueType.WALK_IN,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit,
      checkInTime: normalizeTimeToIso(raw.checkInTime || raw.check_in_time),
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      createdAt: raw.createdAt || raw.created_at,
      updatedAt: raw.updatedAt || raw.updated_at,
      appointmentId: raw.appointmentId || raw.appointment_id,
      patient,
      doctor,
      patientId: raw.patientId || raw.patient_id,
      doctorId: raw.doctorId || raw.doctor_id,
    };
  };

  private normalizeDoctorQueueStats = (raw: any): DoctorQueueStats => {
    return {
      total: raw.total || 0,
      waiting: raw.waiting || 0,
      inConsultation: raw.inConsultation || raw.in_consultation || 0,
      finished: raw.finished || 0,
      walkInCount: raw.walkInCount || raw.walk_in_count || 0,
      scheduledCount: raw.scheduledCount || raw.scheduled_count || 0,
      averageWaitTime: raw.averageWaitTime || raw.average_wait_time,
      estimatedWaitTime: raw.estimatedWaitTime || raw.estimated_wait_time,
      nextPatient: raw.nextPatient ? this.normalizeDoctorQueueEntry(raw.nextPatient) : undefined,
      currentPatient: raw.currentPatient ? this.normalizeDoctorQueueEntry(raw.currentPatient) : undefined,
      averageConsultationTime: raw.averageConsultationTime || raw.average_consultation_time,
    };
  };

  private normalizeStaffQueueStats = (raw: any): StaffQueueStats => {
    return {
      total: raw.total || 0,
      waiting: raw.waiting || 0,
      inConsultation: raw.inConsultation || raw.in_consultation || 0,
      finished: raw.finished || 0,
      walkInCount: raw.walkInCount || raw.walk_in_count || 0,
      scheduledCount: raw.scheduledCount || raw.scheduled_count || 0,
      averageWaitTime: raw.averageWaitTime || raw.average_wait_time,
      estimatedWaitTime: raw.estimatedWaitTime || raw.estimated_wait_time,
      pendingApprovals: raw.pendingApprovals || raw.pending_approvals,
      completedToday: raw.completedToday || raw.completed_today,
    };
  };
}

// Export singleton instance
export const queueService = new QueueService();

// Export individual functions for convenience
export const {
  // Doctor functions
  getDoctorQueue,
  callNextPatient,
  markPatientAsFinished,
  skipPatient,
  
  // Patient functions
  getPatientQueueStatus,
  joinWalkInQueue,
  leaveQueue,
  confirmReady,
  getPatientWalkInHistory,
  
  // Staff functions
  getStaffQueue,
  approveQueueEntry,
  rejectQueueEntry,
  
  // Shared functions
  getQueueDetails,
  searchQueueEntries,
} = queueService;

