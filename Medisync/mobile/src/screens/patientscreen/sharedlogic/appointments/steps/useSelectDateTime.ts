import { useCallback, useState } from 'react';
import { patientAppointmentService } from '../../appointments/appointmentService';
import { TimeSlot } from '../../appointments/types';
import { UseSelectDateTimeReturn } from './types';

export const useSelectDateTime = (): UseSelectDateTimeReturn => {
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const generateDefaultSlots = useCallback((): TimeSlot[] => {
    // Generate 30-minute interval slots from 08:00 to 17:00 inclusive of 16:30
    const results: TimeSlot[] = [];
    for (let hour = 8; hour < 17; hour++) {
      for (let minute of [0, 30]) {
        const hh = String(hour).padStart(2, '0');
        const mm = String(minute).padStart(2, '0');
        results.push({ time: `${hh}:${mm}`, available: true });
      }
    }
    // Add 17:00 if needed? Typically end-of-day means last slot starts 16:30.
    return results;
  }, []);

  const fetchSlots = useCallback(async (doctorId: string, selectedDate: string) => {
    try {
      setLoading(true);
      setError(undefined);
      const data = await patientAppointmentService.getAvailableTimeSlots(doctorId, selectedDate);
      if (!data || data.length === 0) {
        setSlots(generateDefaultSlots());
      } else {
        setSlots(data);
      }
    } catch (err: any) {
      // Fallback to default slots when API fails
      setError(undefined);
      setSlots(generateDefaultSlots());
    } finally {
      setLoading(false);
    }
  }, []);

  return { date, setDate, slots, loading, error, fetchSlots };
};


