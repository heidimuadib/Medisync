import api from './api';

// Note: We can't use async/await inside .find() callback, so we'll handle missing emails differently

export interface StaffQueueEntry {
  id: string;
  queueNumber: number;
  status: string;
  type: string;
  reasonForVisit?: string;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  createdAt: string;
  updatedAt: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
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
    userId?: string;
  };
  doctor: {
    id: string;
    firstName: string;
    lastName: string;
    specialization?: string;
    consultationFee?: number;
  };
  patientId: string;
  doctorId: string;
  wasArrivedBeforeSkip?: boolean;
  createdByStaffId?: string;
}

export interface StaffQueueResponse {
  queue: StaffQueueEntry[];
  stats: {
    total: number;
    waiting: number;
    inConsultation: number;
    finished: number;
    cancelled: number;
    walkInCount: number;
    scheduledCount: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StaffQueueCreationPayload {
  patientEmail: string;
  reasonForVisit: string;
  doctorId: string; // user_id of doctor
  target: 'SELF' | 'DEPENDENT';
  // Primary patient data
  primary_first_name?: string;
  primary_middle_name?: string;
  primary_last_name?: string;
  primary_phone?: string;
  primary_gender?: string;
  primary_dob?: string;
  primary_address?: string;
  // Dependent patient data
  dependent_first_name?: string;
  dependent_middle_name?: string;
  dependent_last_name?: string;
  dependent_relationship?: string;
  dependent_gender?: string;
  dependent_dob?: string;
  dependent_phone?: string;
  dependent_address?: string;
}

class QueueService {
  // Get staff queue with filters
  async getStaffQueue(filters: {
    status?: string;
    type?: string;
    dateFrom?: string;
    dateTo?: string;
    patientName?: string;
    doctorId?: string;
    doctorName?: string;
    search?: string;
    showPendingOnly?: boolean;
    page?: number;
    limit?: number;
  } = {}): Promise<StaffQueueResponse> {
    const params = new URLSearchParams();
    
    if (filters.status) params.append('status', filters.status);
    if (filters.type) params.append('type', filters.type);
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    if (filters.patientName) params.append('patientName', filters.patientName);
    if (filters.doctorId) params.append('doctorId', filters.doctorId);
    if (filters.doctorName) params.append('doctorName', filters.doctorName);
    if (filters.search) params.append('search', filters.search);
    if (filters.showPendingOnly) params.append('showPendingOnly', 'true');
    
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    params.append('page', page.toString());
    params.append('limit', limit.toString());

    const response = await api.get<StaffQueueResponse>(
      `/queue/staff/queue?${params.toString()}`
    );
    return response.data;
  }

  // Create staff queue entry (add patient to queue)
  async createStaffQueue(payload: StaffQueueCreationPayload): Promise<{ message: string; queueEntry: StaffQueueEntry }> {
    const response = await api.post<{ message: string; queueEntry: StaffQueueEntry }>(
      '/queue/staff',
      payload
    );
    return response.data;
  }

  // Skip patient
  async skipQueue(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/skip`
    );
    return response.data;
  }

  // Start consultation (serve)
  async startConsultation(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/start-consultation`
    );
    return response.data;
  }

  // Finish consultation
  async finishConsultation(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/finish`
    );
    return response.data;
  }

  // Recall patient
  async recallQueue(queueId: string): Promise<{ message: string }> {
    const response = await api.post<{ message: string }>(
      `/queue/staff/queue/${queueId}/recall`
    );
    return response.data;
  }

  // Mark as arrived (WAITING → ARRIVED)
  async markArrived(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/mark-arrived`
    );
    return response.data;
  }

  // Call patient (ARRIVED → CALLING)
  async callPatient(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/call`
    );
    return response.data;
  }

  // Mark as no show (CALLING → CANCELLED)
  async markAsNoShow(queueId: string): Promise<{ message: string; queueEntry: any }> {
    const response = await api.post<{ message: string; queueEntry: any }>(
      `/queue/staff/queue/${queueId}/mark-no-show`
    );
    return response.data;
  }

  // Check if patient is already in queue (by email)
  async checkPatientInQueue(patientEmail: string): Promise<{ inQueue: boolean; queueEntry?: StaffQueueEntry }> {
    try {
      console.log('🔍 Checking if patient is in queue:', patientEmail);
      // Get all active queue entries (exclude CANCELLED and DONE) and check if email matches
      const response = await this.getStaffQueue({
        status: undefined, // Get all statuses first, then filter
        page: 1,
        limit: 1000, // Get enough to check
      });
      
      console.log('📋 Total queue entries to check:', response.queue.length);
      
      const emailLower = patientEmail.toLowerCase().trim();
      // Only check active queue entries (not CANCELLED or DONE)
      const activeStatuses = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED'];
      
      // First, try to find matches with existing email fields
      let found = response.queue.find(entry => {
        // Skip if status is CANCELLED or DONE
        if (!activeStatuses.includes(entry.status)) {
          return false;
        }
        
        // Check if email matches the primary user's email
        // For both SELF and DEPENDENT entries, the primary user's email is the account owner's email
        // This email can be in either patient.email or patient.primaryUserEmail
        let entryPatientEmail = entry.patient.email ? entry.patient.email.toLowerCase().trim() : null;
        let entryPrimaryEmail = entry.patient.primaryUserEmail ? entry.patient.primaryUserEmail.toLowerCase().trim() : null;
        
        // Debug log for first few entries
        if (response.queue.indexOf(entry) < 3) {
          console.log('🔍 Checking entry:', {
            queueNumber: entry.queueNumber,
            patientName: `${entry.patient.firstName} ${entry.patient.lastName}`,
            relationship: entry.patient.relationshipToUser,
            entryPatientEmail,
            entryPrimaryEmail,
            searchEmail: emailLower,
            patientUserId: entry.patient.userId,
            hasEmail: !!entryPatientEmail,
            hasPrimaryEmail: !!entryPrimaryEmail
          });
        }
        
        // Match if email is found in either field (both should contain primary user email)
        const matches = (entryPatientEmail && entryPatientEmail === emailLower) || (entryPrimaryEmail && entryPrimaryEmail === emailLower);
        
        if (matches) {
          console.log('✅ Queue check match found:', {
            searchEmail: emailLower,
            entryPatientEmail,
            entryPrimaryEmail,
            queueNumber: entry.queueNumber,
            status: entry.status,
            relationship: entry.patient.relationshipToUser,
            patientName: `${entry.patient.firstName} ${entry.patient.lastName}`
          });
        }
        
        return matches;
      });
      
      // If no match found and we have entries with userId but no email, log warning
      if (!found) {
        const entriesWithMissingEmail = response.queue.filter(entry => {
          if (!activeStatuses.includes(entry.status)) return false;
          const hasEmail = !!entry.patient.email || !!entry.patient.primaryUserEmail;
          return !hasEmail && !!entry.patient.userId;
        });
        
        if (entriesWithMissingEmail.length > 0) {
          console.warn('⚠️ Found queue entries with missing email fields:', entriesWithMissingEmail.map(e => ({
            queueNumber: e.queueNumber,
            patientName: `${e.patient.firstName} ${e.patient.lastName}`,
            userId: e.patient.userId,
            relationship: e.patient.relationshipToUser
          })));
          console.warn('⚠️ Cannot check if patient is in queue - backend is not returning email fields. Please check backend query.');
        }
      }

      console.log('📊 Queue check result:', { inQueue: !!found, foundEntry: found ? `${found.queueNumber} - ${found.patient.firstName} ${found.patient.lastName}` : null });

      return {
        inQueue: !!found,
        queueEntry: found,
      };
    } catch (error) {
      console.error('❌ Error checking if patient is in queue:', error);
      // If check fails, allow submission (fail open)
      return { inQueue: false };
    }
  }
}

export const queueService = new QueueService();

