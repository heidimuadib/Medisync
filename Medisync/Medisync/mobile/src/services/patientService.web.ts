import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';

// Use dynamic API URL for web

export interface Patient {
  id: string;
  user_id?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address?: string;
  relationship_to_user: RelationshipType;
  profile_completed: boolean;
  created_at: string;
  updated_at: string;
}

export type RelationshipType = 'SELF' | 'SON' | 'DAUGHTER' | 'SPOUSE' | 'FATHER' | 'MOTHER' | 'BROTHER' | 'SISTER' | 'GRANDFATHER' | 'GRANDMOTHER' | 'UNCLE' | 'AUNT' | 'COUSIN' | 'OTHER';

export interface CreatePatientData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address?: string;
  relationship_to_user: RelationshipType;
}

export interface UpdatePatientData extends Partial<CreatePatientData> {
  profile_completed?: boolean;
}

class PatientService {
  private async getAuthHeaders() {
    const token = localStorage.getItem('access_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Get all patients managed by the authenticated user
   */
  async getMyPatients(): Promise<Patient[]> {
    try {
      const response = await axios.get(
        getApiUrl('/patient/my-patients'),
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patients;
    } catch (error) {
      console.error('Error fetching patients:', error);
      throw error;
    }
  }

  /**
   * Get a specific patient by ID
   */
  async getPatientById(patientId: string): Promise<Patient> {
    try {
      const response = await axios.get(
        getApiUrl(`/patient/${patientId}`),
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patient;
    } catch (error) {
      console.error('Error fetching patient:', error);
      throw error;
    }
  }

  /**
   * Create a new dependent patient
   */
  async createDependentPatient(patientData: CreatePatientData): Promise<Patient> {
    try {
      const response = await axios.post(
        getApiUrl('/patient/dependents'),
        patientData,
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patient;
    } catch (error) {
      console.error('Error creating patient:', error);
      throw error;
    }
  }

  /**
   * Update an existing patient
   */
  async updatePatient(patientId: string, updateData: UpdatePatientData): Promise<Patient> {
    try {
      const response = await axios.put(
        getApiUrl(`/patient/${patientId}`),
        updateData,
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patient;
    } catch (error) {
      console.error('Error updating patient:', error);
      throw error;
    }
  }

  /**
   * Delete a patient (only dependents, not SELF)
   */
  async deletePatient(patientId: string): Promise<void> {
    try {
      await axios.delete(
        getApiUrl(`/patient/${patientId}`),
        { headers: await this.getAuthHeaders() }
      );
    } catch (error) {
      console.error('Error deleting patient:', error);
      throw error;
    }
  }

  /**
   * Check if a patient's profile is complete
   */
  async checkProfileCompletion(patientId: string): Promise<{ profile_completed: boolean; patient: Patient }> {
    try {
      const response = await axios.get(
        getApiUrl(`/patient/${patientId}/profile-completion`),
        { headers: await this.getAuthHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error checking profile completion:', error);
      throw error;
    }
  }

  /**
   * Get the primary patient (SELF relationship) for a user
   */
  async getPrimaryPatient(): Promise<Patient> {
    try {
      const response = await axios.get(
        getApiUrl('/patient/primary'),
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patient;
    } catch (error) {
      console.error('Error fetching primary patient:', error);
      throw error;
    }
  }

  /**
   * Complete a patient's profile
   */
  async completeProfile(patientId: string, profileData: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    phone_number: string;
    date_of_birth: string;
    gender: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
    address: string;
  }): Promise<Patient> {
    try {
      const response = await axios.put(
        getApiUrl(`/patient/${patientId}`),
        {
          ...profileData,
          profile_completed: true
        },
        { headers: await this.getAuthHeaders() }
      );
      return response.data.patient;
    } catch (error) {
      console.error('Error completing profile:', error);
      throw error;
    }
  }

  /**
   * Fetch latest vitals for a specific patient owned by the authenticated user (web)
   */
  async fetchLatestPatientVitals(patientId: string): Promise<{ vitals: any | null }> {
    try {
      const token = localStorage.getItem('access_token');
      const headers = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } } as any;
      const response = await axios.get(
        getApiUrl(`/patient/patients/${patientId}/vitals/latest`),
        headers
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching latest patient vitals (web):', error);
      throw error;
    }
  }

  /**
   * Get medical records for the authenticated patient
   */
  async getMyMedicalRecords(page: number = 1, limit: number = 20, patientId?: string): Promise<any> {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (patientId) {
        params.append('patientId', patientId);
      }
      
      const response = await axios.get(
        getApiUrl(`/patient/medical-records?${params.toString()}`),
        { headers: await this.getAuthHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching medical records:', error);
      throw error;
    }
  }
}

export default new PatientService();
export const patientService = new PatientService();

// Convenience export matching existing import style in UI
export const fetchLatestPatientVitalsForPatient = async (patientId: string) => {
  return patientService.fetchLatestPatientVitals(patientId);
};

// Legacy functions for backward compatibility
const getAuthHeaders = async () => {
  const token = localStorage.getItem('access_token');
  
  if (!token) {
    throw new Error('No access token found. Please log in again.');
  }
  
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

const handleApiError = (error: any) => {
  if (error.response?.status === 401) {
    // Clear invalid token and redirect to login
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }
  throw error;
};

export const fetchPatientActivity = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/activity'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching patient activity:', error);
    handleApiError(error);
  }
};

export const fetchPatientHealthTips = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/health-tips'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching health tips:', error);
    handleApiError(error);
  }
};

export const fetchPatientAppointments = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/appointments'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching appointments:', error);
    handleApiError(error);
  }
};

export const bookAppointment = async (params: {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reasonForVisit?: string;
}) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl('/patient/appointments'), params, headers);
    return response.data;
  } catch (error) {
    console.error('Error booking appointment:', error);
    handleApiError(error);
  }
};

export const cancelAppointment = async (appointmentId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.delete(getApiUrl(`/patient/appointments/${appointmentId}`), headers);
    return response.data;
  } catch (error) {
    console.error('Error canceling appointment:', error);
    handleApiError(error);
  }
};

export const fetchDoctors = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/doctors'), headers);
    // Backend returns { doctors: [...] }, extract the doctors array
    const doctors = response.data.doctors || [];
    return doctors;
  } catch (error) {
    console.error('Error fetching doctors:', error);
    handleApiError(error);
  }
};

// Fetch a doctor's appointments for a specific date (YYYY-MM-DD)
export const fetchDoctorAppointmentsForDate = async (
  doctorUserId: string,
  date: string
) => {
  try {
    const headers = await getAuthHeaders();
    const params = { doctorUserId, date } as any;
    const response = await axios.get(getApiUrl('/doctor/appointments'), { ...headers, params });
    return response.data;
  } catch (error) {
    console.error('Error fetching doctor appointments for date:', error);
    handleApiError(error);
  }
};

export const fetchPatientWalkInHistory = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/queue/patient/walk-in-history'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching walk-in history:', error);
    handleApiError(error);
  }
};

// --- Queue (Patient) ---
export const patientCheckInToAppointment = async (appointmentId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/check-in`), { appointmentId }, headers);
    return response.data;
  } catch (error) {
    console.error('Error patient check-in:', error);
    handleApiError(error);
  }
};

export const patientJoinWalkInQueue = async (doctorUserId: string, reasonForVisit?: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/walk-in`), { doctorUserId, reasonForVisit }, headers);
    return response.data;
  } catch (error) {
    console.error('Error patient walk-in:', error);
    handleApiError(error);
  }
};

export const getPatientQueueStatus = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/patient/status`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting queue status:', error);
    handleApiError(error);
  }
};

export const getPatientQueueList = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/patient/queue-list`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting queue list:', error);
    handleApiError(error);
  }
};

export const getDoctorQueueForPatients = async (doctorId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/doctor/${doctorId}/queue-for-patients`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting doctor queue for patients:', error);
    handleApiError(error);
  }
};

export const patientLeaveQueue = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/leave`), {}, headers);
    return response.data;
  } catch (error) {
    console.error('Error leaving queue:', error);
    handleApiError(error);
  }
};
