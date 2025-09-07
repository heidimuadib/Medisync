import { useMemo, useCallback } from 'react';

export interface CalendarDay {
  day: number;
  date: Date;
  isToday: boolean;
  isSelected: boolean;
  isPast: boolean;
}

export interface UseCalendarLogicProps {
  selectedDate: Date | null;
  currentMonthYear: { month: number; year: number };
}

export interface UseCalendarLogicReturn {
  calendarData: (CalendarDay | null)[];
  isSameDay: (date1: Date, date2: Date) => boolean;
  navigateMonth: (direction: 'prev' | 'next') => { month: number; year: number };
}

export function useCalendarLogic({ 
  selectedDate, 
  currentMonthYear 
}: UseCalendarLogicProps): UseCalendarLogicReturn {
  
  const isSameDay = useCallback((date1: Date, date2: Date) => {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear();
  }, []);

  const calendarData = useMemo(() => {
    const year = currentMonthYear.year;
    const month = currentMonthYear.month;
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Create array of days
    const days: (CalendarDay | null)[] = [];
    const today = new Date();
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const isPast = date < new Date(today.setHours(0, 0, 0, 0));
      
      days.push({
        day,
        date,
        isToday: isSameDay(date, today),
        isSelected: selectedDate ? isSameDay(date, selectedDate) : false,
        isPast
      });
    }
    
    return days;
  }, [currentMonthYear, selectedDate, isSameDay]);

  const navigateMonth = useCallback((direction: 'prev' | 'next') => {
    const prev = currentMonthYear;
    if (direction === 'prev') {
      if (prev.month === 0) {
        return { month: 11, year: prev.year - 1 };
      } else {
        return { month: prev.month - 1, year: prev.year };
      }
    } else {
      if (prev.month === 11) {
        return { month: 0, year: prev.year + 1 };
      } else {
        return { month: prev.month + 1, year: prev.year };
      }
    }
  }, [currentMonthYear]);

  return {
    calendarData,
    isSameDay,
    navigateMonth
  };
}
