import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';

export interface Doctor {
  id: string;
  user_id?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  specialization: string;
  license_number: string;
  clinic?: string;
  consultation_fee?: number;
  schedule_start_time?: string;
  schedule_end_time?: string;
  days_open?: string[];
  max_appointments_per_day?: number;
  experience_years?: number;
  bio?: string;
  education?: string;
  gender?: string;
  date_of_birth?: string;
  address?: string;
  blackout_dates?: string[];
}

export interface ScheduleBlock {
  id?: string;
  weekday: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
  start_time: string;
  end_time: string;
  capacity_per_block?: number;
}

export interface ExceptionBlock {
  id?: string;
  exception_date: string;
  is_closed: boolean;
  start_time?: string;
  end_time?: string;
  capacity_per_block?: number;
  reason?: string;
}

export interface DoctorSchedule {
  doctor: Doctor;
  schedule_blocks: ScheduleBlock[];
  exception_blocks: ExceptionBlock[];
}

// Fetch all doctors
export const useDoctors = () => {
  return useQuery({
    queryKey: ['doctors'],
    queryFn: async (): Promise<Doctor[]> => {
      const response = await api.get('/users/doctors');
      // The backend returns { doctors: [...] }, not a flat array
      return response.data.doctors || [];
    },
  });
};

// Fetch doctor schedule data
export const useDoctorSchedule = (doctorId: string) => {
  return useQuery({
    queryKey: ['doctor-schedule', doctorId],
    queryFn: async (): Promise<DoctorSchedule> => {
      // Use /users/doctors/:id/schedule for backend compatibility
      const response = await api.get(`/users/doctors/${doctorId}/schedule`);
      return response.data;
    },
    enabled: !!doctorId,
  });
};

// Update doctor schedule blocks
export const useUpdateScheduleBlocks = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ doctorId, blocks }: { doctorId: string; blocks: ScheduleBlock[] }) => {
      const response = await api.put(`/users/doctors/${doctorId}/schedule-blocks`, { blocks });
      return response.data;
    },
    onSuccess: (_, { doctorId }) => {
      queryClient.invalidateQueries({ queryKey: ['doctor-schedule', doctorId] });
    },
  });
};

// Update doctor exception blocks
export const useUpdateExceptionBlocks = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ doctorId, exceptions }: { doctorId: string; exceptions: ExceptionBlock[] }) => {
      const response = await api.put(`/users/doctors/${doctorId}/exception-blocks`, { exceptions });
      return response.data;
    },
    onSuccess: (_, { doctorId }) => {
      queryClient.invalidateQueries({ queryKey: ['doctor-schedule', doctorId] });
    },
  });
};

// Update doctor basic schedule info
export const useUpdateDoctorSchedule = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ doctorId, data }: { 
      doctorId: string; 
      data: {
        schedule_start_time?: string;
        schedule_end_time?: string;
        days_open?: string[];
        max_appointments_per_day?: number;
        blackout_dates?: string[];
      }
    }) => {
      const response = await api.put(`/users/doctors/${doctorId}/schedule`, data);
      return response.data;
    },
    onSuccess: (_, { doctorId }) => {
      queryClient.invalidateQueries({ queryKey: ['doctor-schedule', doctorId] });
      queryClient.invalidateQueries({ queryKey: ['doctors'] });
    },
  });
};
