import { useCallback, useState } from 'react';
import { appointmentService } from '../services';

export interface UseSelectDateTimeReturn {
  date: string | null;
  setDate: (date: string | null) => void;
  loading: boolean;
  error: string | undefined;
  checkAvailability: (doctorId: string, selectedDate: string) => Promise<boolean>;
}

export const useSelectDateTime = (): UseSelectDateTimeReturn => {
  const [date, setDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const checkAvailability = useCallback(async (doctorId: string, selectedDate: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(undefined);
      const data = await appointmentService.getDoctorAvailabilityForDate(doctorId, selectedDate);
      return data.isAvailable;
    } catch (err: any) {
      // For date-only bookings, assume doctor is available every day including weekends
      setError(undefined);
      return true;
    } finally {
      setLoading(false);
    }
  }, []);

  return { 
    date, 
    setDate, 
    loading, 
    error, 
    checkAvailability,
  };
};
