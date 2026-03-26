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
      
      if (!data.isAvailable) {
        setError(data.reason || 'This date is currently unavailable for appointments.');
        return false;
      }
      
      return true;
    } catch (err: any) {
      // If it fails, assume available but don't set error unless we want to be strict
      // For now we keep it lenient but log it
      console.log('Availability check failed:', err);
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
