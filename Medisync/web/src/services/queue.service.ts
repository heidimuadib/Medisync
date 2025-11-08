import api from './api';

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
}

export const queueService = new QueueService();

