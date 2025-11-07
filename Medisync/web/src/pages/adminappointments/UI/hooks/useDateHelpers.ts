import { useMemo } from 'react';

export const getDaysInMonth = (month: number, year: number) => {
  return new Date(year, month, 0).getDate();
};

export const useDobDateHelpers = (year: number, month: number, day: number) => {
  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 100 }, (_, i) => currentYear - i);
  }, []);

  const availableMonths = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const today = new Date();
    if (year === today.getFullYear()) {
      return months.filter(m => m <= today.getMonth() + 1);
    }
    return months;
  }, [year]);

  const availableDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(month, year);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const today = new Date();
    if (year === today.getFullYear() && month === today.getMonth() + 1) {
      return days.filter(d => d <= today.getDate());
    }
    return days;
  }, [month, year]);

  return { availableYears, availableMonths, availableDays };
};

export const useAppointmentDateHelpers = (year: number, month: number) => {
  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => currentYear + i);
  }, []);

  const availableMonths = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const today = new Date();
    if (year === today.getFullYear()) {
      return months.filter(m => m >= today.getMonth() + 1);
    }
    return months;
  }, [year]);

  const availableDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(month, year);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const today = new Date();
    if (year === today.getFullYear() && month === today.getMonth() + 1) {
      return days.filter(d => d >= today.getDate());
    }
    return days;
  }, [month, year]);

  return { availableYears, availableMonths, availableDays };
};

