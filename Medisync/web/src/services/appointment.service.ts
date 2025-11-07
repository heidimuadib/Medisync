// Web appointment service
// Mirrors the mobile appointment service structure for consistency
// Uses web-specific API setup (axios with interceptors)

import api from './api';
import {
  AppointmentStatus,
  StaffAppointment,
  AppointmentListResponse,
  AppointmentUpdateResponse,
  AppointmentError,
  StaffAppointmentCreationPayload,
  AppointmentStats,
} from '../types/appointment.types';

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
const normalizeDateToYmd = (d?: string): string => {
  if (!d) return '';
  // Backend always returns dates as "YYYY-MM-DD"
  if (d.includes('T')) return d.split('T')[0];
  return d;
};

class AppointmentService {
  // API base is already set in axios instance, so we don't need to prepend /api

  // Normalize staff appointment response
  private normalizeStaffAppointment = (raw: any): StaffAppointment => {
    const appointmentDate = normalizeDateToYmd(
      raw.appointmentDate || raw.appointment_date || raw.date || raw.appointment_day
    );

    const patientRaw = raw.patient || {};
    const doctorRaw = raw.doctor || {};

    const patient = {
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

    const doctor = {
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

    // Store doctor_id for client-side filtering if needed
    const doctorId = raw.doctor_id || doctor.id;

    return {
      id: raw.id,
      patient,
      doctor,
      appointmentDate,
      status: (raw.status || AppointmentStatus.PENDING) as AppointmentStatus,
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
      // Store doctor_id for client-side filtering if needed
      doctor_id: doctorId,
    } as any; // Use 'as any' to allow doctor_id property
  };

  // Get staff appointments (all appointments for admin/staff view)
  async getStaffAppointments(
    filters: {
      status?: AppointmentStatus;
      dateFrom?: string;
      dateTo?: string;
      patientName?: string;
      doctorName?: string;
      doctorId?: string; // Optional: support doctorId for client-side filtering (from doctors table)
      doctorUserId?: string; // Optional: support doctorUserId filter (from users table)
      approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
      searchQuery?: string;
      page?: number;
      limit?: number;
    } = {},
    page = 1,
    limit = 20
  ): Promise<AppointmentListResponse<StaffAppointment>> {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.patientName) params.append('patientName', filters.patientName);
      if (filters.doctorName) params.append('doctorName', filters.doctorName);
      if (filters.doctorId) params.append('doctorId', filters.doctorId); // Support doctorId filter (from doctors table)
      if (filters.doctorUserId) params.append('doctorUserId', filters.doctorUserId); // Support doctorUserId filter (from users table)
      if (filters.approvalStatus) params.append('approvalStatus', filters.approvalStatus);
      if (filters.searchQuery) params.append('search', filters.searchQuery);
      
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await api.get<any>(
        `/staff/appointments?${params.toString()}`
      );

      // Handle both old format (array) and new format (AppointmentListResponse)
      if (Array.isArray(response.data)) {
        // Backend returns array directly: res.json(processedRows)
        const appointments = response.data.map(this.normalizeStaffAppointment);
        const stats: AppointmentStats = {
          total: appointments.length,
          scheduled: appointments.filter(apt => apt.status === 'SCHEDULED').length,
          completed: appointments.filter(apt => apt.status === 'COMPLETED').length,
          cancelled: appointments.filter(apt => apt.status === 'CANCELLED').length,
          noShow: appointments.filter(apt => apt.status === 'NO_SHOW').length,
          inProgress: appointments.filter(apt => apt.status === 'IN_PROGRESS').length,
          pending: appointments.filter(apt => apt.status === 'PENDING').length,
          approved: appointments.filter(apt => apt.status === 'APPROVED').length,
          rejected: appointments.filter(apt => apt.status === 'REJECTED').length,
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

  // Staff: Create appointment (auto-approved) - matches mobile app pattern
  async staffCreateAppointment(
    payload: StaffAppointmentCreationPayload
  ): Promise<AppointmentUpdateResponse<any>> {
    try {
      // Transform legacy fields to new format if needed (for backward compatibility)
      const transformedPayload = {
        ...payload,
        // If target is SELF and we have legacy fields, map them to primary fields
        ...(payload.target === 'SELF' && (payload as any).firstName && {
          primary_first_name: (payload as any).firstName,
          primary_last_name: (payload as any).lastName,
          primary_phone: (payload as any).phone,
          primary_gender: (payload as any).gender,
          primary_dob: (payload as any).dateOfBirth,
          primary_address: (payload as any).address,
        }),
        // If target is DEPENDENT and we have legacy fields, map them to dependent fields
        ...(payload.target === 'DEPENDENT' && (payload as any).firstName && {
          dependent_first_name: (payload as any).firstName,
          dependent_last_name: (payload as any).lastName,
          dependent_phone: (payload as any).phone,
          dependent_gender: (payload as any).gender,
          dependent_dob: (payload as any).dateOfBirth,
          dependent_address: (payload as any).address,
        }),
      };
      
      const response = await api.post<AppointmentUpdateResponse<any>>(
        '/staff/appointments',
        transformedPayload
      );
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Approve appointment
  async approveAppointment(
    appointmentId: string,
    notes?: string
  ): Promise<AppointmentUpdateResponse<StaffAppointment>> {
    try {
      const response = await api.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `/staff/appointments/${appointmentId}`,
        { status: 'APPROVED', notes }
      );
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
      const response = await api.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `/staff/appointments/${appointmentId}`,
        { status: 'REJECTED', reason }
      );
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }

  // Cancel appointment
  async cancelStaffAppointment(
    appointmentId: string,
    reason?: string
  ): Promise<AppointmentUpdateResponse<StaffAppointment>> {
    try {
      const response = await api.patch<AppointmentUpdateResponse<StaffAppointment>>(
        `/staff/appointments/${appointmentId}`,
        { status: 'CANCELLED', reason }
      );
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  }
}

// Export singleton instance
export const appointmentService = new AppointmentService();

// Export individual functions for convenience
export const {
  getStaffAppointments,
  staffCreateAppointment,
  approveAppointment,
  rejectAppointment,
  cancelStaffAppointment,
} = appointmentService;

