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
    // If user missing, allow component to handle it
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
    // getApiUrl('') returns something like 'https://host/api/' — strip trailing slash
    this.baseUrl = getApiUrl('').replace(/\/+$/, '');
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

      // Get the current user's ID from the auth headers
      const token = await secureStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Decode the JWT token to get the user ID
      const payload = JSON.parse(atob(token.split('.')[1]));
      const doctorId = payload.id;

      const response = await axios.get(
        `${this.baseUrl}/queue/doctor/${doctorId}?${params.toString()}`,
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

  // Start serving patient (CALLING → SERVING)
  async startServingPatient(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/doctor/queue/${queueEntryId}/start-serving`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Mark patient as done (SERVING → DONE)
  async markPatientAsDone(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/doctor/queue/${queueEntryId}/mark-done`,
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
  async getPatientQueueStatus(patientEmail?: string, patientId?: string, firstName?: string, lastName?: string): Promise<any> {
    try {
      const headers = await getAuthHeaders();
      const cleanEmail = (patientEmail || '').trim().toLowerCase();
      const cleanFirstName = (firstName || '').trim().toLowerCase();
      const cleanLastName = (lastName || '').trim().toLowerCase();
      
      const params = new URLSearchParams();
      if (cleanEmail) params.append('email', cleanEmail);
      if (patientId) params.append('patientId', patientId);
      
      const url = `${this.baseUrl}/queue/patient/status?${params.toString()}`;

      // PERFORM ALL CHECKS IN PARALLEL FOR MAXIMUM SPEED
      const [primaryResp, staffSearchResp, specificSearchResp] = await Promise.all([
        axios.get(url, headers).catch(() => ({ data: { joined: false } })),
        cleanEmail || (firstName && lastName) ? axios.get(`${this.baseUrl}/queue/staff/queue?search=${encodeURIComponent(cleanEmail || `${firstName} ${lastName}`)}&limit=200`, headers).catch(() => null) : Promise.resolve(null),
        patientId ? axios.get(`${this.baseUrl}/queue/staff/queue/search?q=${encodeURIComponent(patientId)}`, headers).catch(() => null) : Promise.resolve(null),
      ]);

      // 1. Check Primary Response FIRST
      if (primaryResp.data && primaryResp.data.joined) {
        return primaryResp.data;
      }

      // 2. Scan Staff Searches if identity info is provided
      const searchQuery = cleanEmail || patientId || (cleanFirstName && cleanLastName);
      if (searchQuery) {
        const allEntries: any[] = [];
        const processResults = (res: any) => {
          if (!res) return;
          const entries = Array.isArray(res) ? res : (res.queue || res.queueEntries || res.data || []);
          allEntries.push(...entries);
        };
        
        processResults(staffSearchResp?.data);
        processResults(specificSearchResp?.data);

        // Find active entry matching any available identity field
        const activeEntry = allEntries.find((e: any) => {
          const statusUpper = String(e.status || '').toUpperCase();
          if (!['WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED'].includes(statusUpper)) return false;

          // Check by ID first (most specific)
          if (patientId) {
            const entryPatientId = String(e.patientId || e.patient_id || e.patient?.id || '');
            if (entryPatientId === String(patientId)) return true;
          }

          // Check by Email
          if (cleanEmail) {
            const patient = e.patient || {};
            const candidateEmails = [
              patient.email,
              patient.primaryUserEmail,
              patient.primary_user_email,
              e.email,
              e.patientEmail,
              e.patient_email,
              e.patientEmailAddress,
              e.user_email
            ].map(email => String(email || '').trim().toLowerCase());

            if (candidateEmails.includes(cleanEmail)) return true;
          }

          // Check by Name (backup for walk-ins without email)
          if (cleanFirstName && cleanLastName) {
            const entryFirst = String(e.patient_first_name || e.patientFirstName || e.patient?.firstName || e.patient?.first_name || '').trim().toLowerCase();
            const entryLast = String(e.patient_last_name || e.patientLastName || e.patient?.lastName || e.patient?.last_name || '').trim().toLowerCase();
            if (entryFirst === cleanFirstName && entryLast === cleanLastName) return true;
          }

          return false;
        });

        if (activeEntry) {
          const docId = activeEntry.doctor_id || activeEntry.doctorId || activeEntry.doctor?.id;
          const docUserId = activeEntry.doctor?.userId || activeEntry.doctor?.userid || activeEntry.doctorUserId || docId;

          return {
            joined: true,
            id: activeEntry.id,
            queueNumber: activeEntry.queue_number || activeEntry.queueNumber,
            status: String(activeEntry.status || '').toUpperCase() || 'WAITING',
            peopleAhead: activeEntry.people_ahead || 0,
            doctor: activeEntry.doctor || { 
              id: docId, 
              userId: docUserId, 
              firstName: activeEntry.doctor_first_name || activeEntry.doctorFirstName, 
              lastName: activeEntry.doctor_last_name || activeEntry.doctorLastName 
            },
            patient: activeEntry.patient || {
              firstName: activeEntry.patient_first_name || activeEntry.patientFirstName,
              lastName: activeEntry.patient_last_name || activeEntry.patientLastName,
              email: cleanEmail
            },
            doctorId: docId,
            doctorUserId: docUserId,
            checkInTime: activeEntry.check_in_time || activeEntry.checkInTime,
            isGuestView: true
          };
        }
      }

      return primaryResp.data || { joined: false };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Public view for patients: get full queue for a specific doctor (even if not joined)
  async getDoctorQueueForPatients(doctorId: string): Promise<{
    queue: Array<{ id: string; queueNumber: number; status: string; patientUserId?: string }>,
    next?: { queueNumber: number | string; patientUserId?: string } | null,
    upcoming?: Array<{ queueNumber: number | string }>,
    isDoctorClosed?: boolean,
    doctorClosedReason?: string | null
  }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get(
        `${this.baseUrl}/queue/doctor/${doctorId}/queue-for-patients`,
        headers
      );
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Consolidated Patient Dashboard - Returns everything (status, list, ahead, serving) in ONE request
  async getPatientQueueList(patientEmail?: string, patientId?: string, firstName?: string, lastName?: string): Promise<any> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      if (patientEmail) params.append('email', patientEmail);
      if (patientId) params.append('patientId', patientId);
      
      const url = `${this.baseUrl}/queue/patient/queue-list?${params.toString()}`;
      const response = await axios.get(url, headers);
      
      return response.data;
    } catch (error) {
      console.error('[QueueService] getPatientQueueList error:', error);
      throw handleApiError(error);
    }
  }

  // Join walk-in queue
  async joinWalkInQueue(doctorId: string, reasonForVisit?: string, patientId?: string): Promise<{ success: boolean; message?: string; data?: any }> {
    try {
      const headers = await getAuthHeaders();
      const url = `${this.baseUrl}/queue/patient/walk-in`;
      const requestData = {
        doctorUserId: doctorId,
        reasonForVisit,
        patientId,
      };

      const response = await axios.post(url, requestData, headers);

      // Backend returns { message: 'Successfully joined walk-in queue', queueEntry }
      return {
        success: true,
        message: response.data.message || 'Successfully joined queue',
        data: response.data
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Leave queue
  async leaveQueue(patientEmail?: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const url = patientEmail 
        ? `${this.baseUrl}/queue/patient/leave?email=${encodeURIComponent(patientEmail)}`
        : `${this.baseUrl}/queue/patient/leave`;
      const response = await axios.post(url, {}, headers);

      // Backend returns { message: 'Successfully left queue' }
      return {
        success: true,
        message: response.data.message || 'Successfully left queue'
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Cancel patient entry as staff
  async cancelQueueEntryAsStaff(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      // Try no-show or cancel endpoint
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueEntryId}/mark-no-show`,
        {},
        headers
      );
      return { success: true, message: response.data?.message || 'Entry cancelled' };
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
  // STAFF ENDPOINTS (Updated for new flow)
  // ========================================

  // Get staff queue with filters and pagination
  async getStaffQueue(
    filters: StaffQueueFilters = {},
    page = 1,
    limit = 20
  ): Promise<{ queue: StaffQueueEntry[]; stats: StaffQueueStats; pagination?: any }> {
    try {
      const headers = await getAuthHeaders();

      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      if (filters.showPendingOnly) params.append('showPendingOnly', filters.showPendingOnly.toString());

      const url = `${this.baseUrl}/queue/staff/queue?${params.toString()}`;

      const response = await axios.get(url, headers);

      // Be extremely flexible with response format: handle .queue, .data, or direct array
      const rawData = response.data;
      let rawQueue = [];
      
      if (Array.isArray(rawData)) {
        rawQueue = rawData;
      } else if (rawData && Array.isArray(rawData.queue)) {
        rawQueue = rawData.queue;
      } else if (rawData && Array.isArray(rawData.queueEntries)) {
        rawQueue = rawData.queueEntries;
      } else if (rawData && Array.isArray(rawData.data)) {
        rawQueue = rawData.data;
      } else if (rawData && Array.isArray(rawData.results)) {
        rawQueue = rawData.results;
      }

      const queue = rawQueue.map((raw: any) => this.normalizeStaffQueueEntry(raw));
      const stats = response.data.stats || {};
      const pagination = response.data.pagination;

      return { queue, stats, pagination };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Mark patient as arrived (WAITING → ARRIVED)
  async markPatientAsArrived(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueEntryId}/mark-arrived`,
        {},
        headers
      );


      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Call patient (ARRIVED → CALLING)
  async callPatient(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueEntryId}/call`,
        {},
        headers
      );


      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Recall patient (CALLING → CALLING with notification)
  async recallPatient(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueEntryId}/recall`,
        {},
        headers
      );

      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Mark patient as no show (CALLING → CANCELLED)
  async markPatientAsNoShow(queueEntryId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueEntryId}/mark-no-show`,
        {},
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
      relationshipToUser: raw.relationship_to_user,
      dateOfBirth: raw.date_of_birth,
      gender: raw.gender,
      address: raw.address,
      primaryUserFirstName: raw.primary_user_first_name,
      primaryUserLastName: raw.primary_user_last_name,
    };

    const patient: Patient = {
      id: patientRaw.id,
      userId: patientRaw.userId || patientRaw.id,
      firstName: patientRaw.firstName || patientRaw.first_name,
      lastName: patientRaw.lastName || patientRaw.last_name,
      email: patientRaw.email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url,
      relationshipToUser: patientRaw.relationshipToUser || patientRaw.relationship_to_user,
      dateOfBirth: patientRaw.dateOfBirth || patientRaw.date_of_birth,
      gender: patientRaw.gender,
      address: patientRaw.address,
      primaryUserFirstName: patientRaw.primaryUserFirstName || patientRaw.primary_user_first_name,
      primaryUserLastName: patientRaw.primaryUserLastName || patientRaw.primary_user_last_name,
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
      patientId: raw.patientId || raw.patient_id,
      peopleAhead: raw.peopleAhead || raw.people_ahead || 0,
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
    // Check both patient and user properties as different endpoints return different structures
    const patientRaw = raw.patient || raw.user || {};
    // Ensure we handle when the doctor info is nested or flat
    const doctorRaw = raw.doctor || {
      id: raw.doctor_id || raw.doctorId || '',
      userId: raw.doctor_user_id || raw.doctorUserId || '',
      firstName: raw.doctor_firstName || raw.doctor_first_name || '',
      lastName: raw.doctor_lastName || raw.doctor_last_name || '',
      email: raw.doctor_email || '',
      specialization: raw.doctor_specialization || '',
      consultationFee: raw.doctor_consultation_fee
    };

    const patient: Patient = {
      id: patientRaw.id,
      userId: patientRaw.userId || patientRaw.id,
      firstName: patientRaw.firstName || patientRaw.first_name,
      lastName: patientRaw.lastName || patientRaw.last_name,
      email: patientRaw.email,
      phoneNumber: patientRaw.phoneNumber || patientRaw.phone_number,
      profilePictureUrl: patientRaw.profilePictureUrl || patientRaw.profile_picture_url,
      relationshipToUser: patientRaw.relationshipToUser || patientRaw.relationship_to_user,
      dateOfBirth: patientRaw.dateOfBirth || patientRaw.date_of_birth,
      gender: patientRaw.gender,
      address: patientRaw.address,
      primaryUserFirstName: patientRaw.primaryUserFirstName || patientRaw.primary_user_first_name,
      primaryUserLastName: patientRaw.primaryUserLastName || patientRaw.primary_user_last_name,
      primaryUserEmail: patientRaw.primaryUserEmail || patientRaw.primary_user_email,
      primaryUserPhone: patientRaw.primaryUserPhone || patientRaw.primary_user_phone,
      primaryUserAddress: patientRaw.primaryUserAddress || patientRaw.primary_user_address,
      primaryUserDOB: patientRaw.primaryUserDOB || patientRaw.primary_user_dob,
      primaryUserGender: patientRaw.primaryUserGender || patientRaw.primary_user_gender,
      primaryPatientId: patientRaw.primaryPatientId || patientRaw.primary_patient_id,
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

    // Normalize status to match QueueStatus enum (backend may send lowercase like 'waiting')
    const rawStatus: string | undefined = raw.status;
    const normalizedStatus: QueueStatus = (() => {
      if (!rawStatus) return QueueStatus.WAITING;
      const upper = String(rawStatus).toUpperCase();
      switch (upper) {
        case 'WAITING': return QueueStatus.WAITING;
        case 'ARRIVED': return QueueStatus.ARRIVED;
        case 'CALLING': return QueueStatus.CALLING;
        case 'SERVING': return QueueStatus.SERVING;
        case 'DONE': return QueueStatus.DONE;
        case 'CANCELLED': return QueueStatus.CANCELLED;
        case 'SKIPPED': return QueueStatus.SKIPPED;
        default: return QueueStatus.WAITING;
      }
    })();

    const normalizedEntry = {
      id: String(raw.id || raw._id || ''),
      queueNumber: String(raw.queueNumber ?? raw.queue_number ?? ''),
      status: normalizedStatus,
      type: raw.type || raw.queue_type || QueueType.WALK_IN,
      reasonForVisit: raw.reasonForVisit || raw.reason_for_visit || '',
      checkInTime: normalizeTimeToIso(raw.checkInTime || raw.check_in_time),
      consultationStartTime: raw.consultationStartTime || raw.consultation_start_time,
      consultationEndTime: raw.consultationEndTime || raw.consultation_end_time,
      createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
      updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString(),
      appointmentId: raw.appointmentId || raw.appointment_id,
      patient,
      doctor,
      patientId: String(raw.patientId || raw.patient_id || ''),
      doctorId: String(raw.doctorId || raw.doctor_id || ''),
      peopleAhead: Number(raw.peopleAhead || raw.people_ahead || 0),
      wasArrivedBeforeSkip: !!(raw.wasArrivedBeforeSkip || raw.was_arrived_before_skip),
      createdByStaffId: raw.createdByStaffId || raw.created_by_staff_id || null,
    };

    return normalizedEntry;
  };

  private normalizeDoctorQueueStats = (raw: any): DoctorQueueStats => {
    return {
      total: raw.total || 0,
      waiting: raw.waiting || 0,
      arrived: raw.arrived || 0,
      calling: raw.calling || 0,
      serving: raw.serving || 0,
      done: raw.done || 0,
      cancelled: raw.cancelled || 0,
      skipped: raw.skipped || 0,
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
      arrived: raw.arrived || 0,
      calling: raw.calling || 0,
      serving: raw.serving || 0,
      done: raw.done || 0,
      cancelled: raw.cancelled || 0,
      skipped: raw.skipped || 0,
      walkInCount: raw.walkInCount || raw.walk_in_count || 0,
      scheduledCount: raw.scheduledCount || raw.scheduled_count || 0,
      averageWaitTime: raw.averageWaitTime || raw.average_wait_time,
      estimatedWaitTime: raw.estimatedWaitTime || raw.estimated_wait_time,
      pendingApprovals: raw.pendingApprovals || raw.pending_approvals,
      completedToday: raw.completedToday || raw.completed_today,
    };
  };

  // ========================================
  // STAFF QUEUE MANAGEMENT METHODS
  // ========================================

  // Skip patient
  async skipPatient(queueId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueId}/skip`,
        {},
        headers
      );


      return { success: true, message: response.data.message };
    } catch (error) {
      throw handleApiError(error);
    }
  }


  // Rejoin queue (SKIPPED → WAITING with NEW number)
  async rejoinQueue(queueId: string): Promise<{ success: boolean; message?: string; data?: any }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueId}/rejoin`,
        {},
        headers
      );

      return { 
        success: true, 
        message: response.data.message || 'Patient successfully rejoined',
        data: response.data 
      };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Start consultation
  async startConsultation(queueId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueId}/start-consultation`,
        {},
        headers
      );
      return { success: true, message: response.data.message };
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Finish consultation
  async finishConsultation(queueId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.post(
        `${this.baseUrl}/queue/staff/queue/${queueId}/finish`,
        {},
        headers
      );
      return { success: true, message: response.data.message };
    } catch (error) {
      throw handleApiError(error);
    }
  }
}

// Export singleton instance
export const queueService = new QueueService();

// Export individual functions for convenience
export const {
  // Doctor functions
  getDoctorQueue,
  startServingPatient,
  markPatientAsDone,

  // Patient functions
  getPatientQueueStatus,
  getPatientQueueList,
  getDoctorQueueForPatients,
  joinWalkInQueue,
  leaveQueue,
  confirmReady,

  // Staff functions
  getStaffQueue,
  markPatientAsArrived,
  callPatient,
  recallPatient,
  skipPatient,
  rejoinQueue,
  startConsultation,
  finishConsultation,
  markPatientAsNoShow,

  // Shared functions
  getQueueDetails,
  searchQueueEntries,
} = queueService;

export async function joinWalkInQueueAsStaff(
  doctorUserId: string,
  patientEmail: string,
  reasonForVisit?: string,
  target: string = 'SELF',
  extraFields: Record<string, any> = {}
) {
  const headers = await getAuthHeaders();
  const url = `${queueService['baseUrl']}/queue/staff`;
  const requestData = {
    doctorId: doctorUserId,
    patientEmail: patientEmail,
    reasonForVisit: reasonForVisit || 'Walk-in consultation',
    target: target,
    ...extraFields
  };

  try {
    const response = await axios.post(url, requestData, headers);
    return response.data;
  } catch (error: any) {
    throw error;
  }
}

