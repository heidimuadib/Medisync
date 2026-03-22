import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';
import { secureStorage } from '../utils/secureStorage';

export interface Patient {
  id: string;
  user_id?: string;
  userId?: string; // camelCase alias
  first_name: string;
  firstName?: string; // camelCase alias
  middle_name?: string;
  middleName?: string; // camelCase alias
  last_name: string;
  lastName?: string; // camelCase alias
  email?: string;
  phone_number?: string;
  phoneNumber?: string; // camelCase alias
  date_of_birth?: string;
  dateOfBirth?: string; // camelCase alias
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address?: string;
  relationship_to_user: RelationshipType;
  relationshipToUser?: RelationshipType; // camelCase alias
  profile_completed: boolean;
  profileCompleted?: boolean; // camelCase alias
  primaryUserFirstName?: string;
  primary_user_first_name?: string;
  primaryUserLastName?: string;
  primary_user_last_name?: string;
  primaryUserEmail?: string;
  primaryUserPhone?: string;
  primaryUserAddress?: string;
  primaryUserDOB?: string;
  primaryUserGender?: string;
  created_at: string;
  updated_at: string;
  profile_picture_url?: string;
  profilePictureUrl?: string;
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
    const token = await secureStorage.getItem('access_token');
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
   * Fetch all doctors available for patients
   */
  async fetchDoctors(): Promise<any[]> {
    try {
      const response = await axios.get(
        getApiUrl('/patient/doctors'),
        { headers: await this.getAuthHeaders() }
      );
      // Backend returns { doctors: [...] }, extract the doctors array
      const doctors = response.data.doctors || [];
      return doctors;
    } catch (error) {
      console.error('Error fetching doctors:', error);
      throw error;
    }
  }

  async fetchLatestPatientVitals(patientId: string): Promise<{ vitals: any | null }> {
    try {
      const response = await axios.get(
        getApiUrl(`/patient/patients/${patientId}/vitals/latest`),
        { headers: await this.getAuthHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching latest patient vitals:', error);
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

// Add non-class (legacy) export for fetchDoctors for import style parity with .web
export const fetchDoctors = async () => {
  return patientService.fetchDoctors();
};

// Convenience export matching existing import style in UI
export const fetchLatestPatientVitalsForPatient = async (patientId: string) => {
  return patientService.fetchLatestPatientVitals(patientId);
};