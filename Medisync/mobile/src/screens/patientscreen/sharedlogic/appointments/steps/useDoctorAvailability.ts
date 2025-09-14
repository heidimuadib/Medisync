import { useCallback, useState } from 'react';
import { patientAppointmentService } from '../../appointments/appointmentService';

// Represents the general availability for a single day (e.g., from the recurring schedule)
export interface DoctorAvailability {
  date: string;
  isAvailable: boolean;
}

// Represents a specific exception entry from the doctor_exceptions table
export interface DoctorException {
  date: string; // YYYY-MM-DD
  is_available: boolean;
  start_time?: string; // HH:MM:SS
  end_time?: string; // HH:MM:SS
  reason?: string;
}

export interface UseDoctorAvailabilityReturn {
  availability: DoctorAvailability[];
  exceptionDates: DoctorException[]; // Changed from string[] to DoctorException[]
  loading: boolean;
  error: string | undefined;
  fetchAvailability: (doctorId: string, startDate: string, endDate: string) => Promise<void>;
  fetchExceptionDates: (doctorId: string, month: string) => Promise<void>;
}

export const useDoctorAvailability = (): UseDoctorAvailabilityReturn => {
  const [availability, setAvailability] = useState<DoctorAvailability[]>([]);
  const [exceptionDates, setExceptionDates] = useState<DoctorException[]>([]); // Correctly typed
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  // Fetches the general availability based on the doctor's recurring schedule
  const fetchAvailability = useCallback(async (doctorId: string, startDate: string, endDate: string) => {
    try {
      setLoading(true);
      setError(undefined);
      const data = await patientAppointmentService.getDoctorAvailability(doctorId, startDate, endDate);
      setAvailability(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch doctor availability');
      setAvailability([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetches the specific exception dates for a given month
  const fetchExceptionDates = useCallback(async (doctorId: string, month: string) => {
    try {
      // This service call now returns DoctorException[] thanks to the backend fix
      const dates = await patientAppointmentService.getDoctorExceptionDates(doctorId, month);
      console.log('fetchExceptionDates - Raw data:', dates);
      setExceptionDates(Array.isArray(dates) ? dates : []);
    } catch (error) {
      console.error('Error fetching exception dates:', error);
      setExceptionDates([]);
    }
  }, []);

  return {
    availability,
    loading,
    error,
    fetchAvailability,
    exceptionDates, // This is now an array of objects as expected by the component
    fetchExceptionDates,
  };
};