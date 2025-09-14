import { useCallback, useState, useEffect } from 'react';
import { patientAppointmentService } from '../../appointments/appointmentService';

export interface DoctorAvailability {
  date: string;
  isAvailable: boolean;
}

export interface UseDoctorAvailabilityReturn {
  availability: DoctorAvailability[];
  loading: boolean;
  error: string | undefined;
  fetchAvailability: (doctorId: string, startDate: string, endDate: string) => Promise<void>;
  isDateAvailable: (date: string) => boolean;
  exceptionDates: string[];
  fetchExceptionDates: (doctorId: string, month: string) => Promise<void>;
}

export const useDoctorAvailability = (): UseDoctorAvailabilityReturn => {
  const [availability, setAvailability] = useState<DoctorAvailability[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [exceptionDates, setExceptionDates] = useState<string[]>([]);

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

  const fetchExceptionDates = useCallback(async (doctorId: string, month: string) => {
    try {
      const dates = await patientAppointmentService.getDoctorExceptionDates(doctorId, month);
      setExceptionDates(Array.isArray(dates) ? dates : []);
    } catch (error) {
      console.error('Error fetching exception dates:', error);
      setExceptionDates([]);
    }
  }, []);

  const isDateAvailable = useCallback((date: string) => {
    if (Array.isArray(exceptionDates) && exceptionDates.includes(date)) {
      return false;
    }
    if (!Array.isArray(availability)) return true; // Safety check
    const dateAvailability = availability.find(a => a.date === date);
    // If we have availability data, use it; otherwise assume available (optimistic)
    return dateAvailability ? dateAvailability.isAvailable : true;
  }, [availability, exceptionDates]);

  return {
    availability,
    loading,
    error,
    fetchAvailability,
    isDateAvailable,
    exceptionDates,
    fetchExceptionDates,
  };
};
