import { useMemo, useCallback } from 'react';

export interface TimeSlot {
  time: string;
  isSelected: boolean;
  isPast: boolean;
}

export interface UseTimeSelectionLogicProps {
  selectedDate: Date | null;
  selectedTime: string | null;
  availableTimes: (date: Date) => string[];
}

export interface UseTimeSelectionLogicReturn {
  timeSlots: TimeSlot[];
  fallbackTimes: string[];
  displayTimes: string[];
  isTimeSlotSelected: (time: string) => boolean;
  isTimeSlotPast: (time: string) => boolean;
}

export function useTimeSelectionLogic({
  selectedDate,
  selectedTime,
  availableTimes
}: UseTimeSelectionLogicProps): UseTimeSelectionLogicReturn {

  const fallbackTimes = useMemo(() => [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
  ], []);

  const displayTimes = useMemo(() => {
    if (!selectedDate) return [];
    const times = availableTimes(selectedDate);
    return times.length > 0 ? times : fallbackTimes;
  }, [selectedDate, availableTimes, fallbackTimes]);

  const isTimeSlotSelected = useCallback((time: string) => {
    return selectedTime === time;
  }, [selectedTime]);

  const isTimeSlotPast = useCallback((time: string) => {
    if (!selectedDate) return false;
    
    try {
      const [hours, minutes] = time.split(':').map(Number);
      const slotDateTime = new Date(selectedDate);
      slotDateTime.setHours(hours, minutes, 0, 0);
      
      const now = new Date();
      return slotDateTime < now;
    } catch (error) {
      console.error('Error checking if time slot is past:', error);
      return false;
    }
  }, [selectedDate]);

  const timeSlots = useMemo(() => {
    return displayTimes.map(time => ({
      time,
      isSelected: isTimeSlotSelected(time),
      isPast: isTimeSlotPast(time)
    }));
  }, [displayTimes, isTimeSlotSelected, isTimeSlotPast]);

  return {
    timeSlots,
    fallbackTimes,
    displayTimes,
    isTimeSlotSelected,
    isTimeSlotPast
  };
}
