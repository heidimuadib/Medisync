import { useMemo, useState } from 'react';

export const MONTH_LABELS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export interface UseCalendarPickerReturn {
  currentMonth: Date;
  monthLabel: string;
  monthDays: (Date | null)[];
  showMonthDropdown: boolean;
  showYearDropdown: boolean;
  years: number[];
  setMonthIndex: (idx: number) => void;
  setYearValue: (year: number) => void;
  toggleMonthDropdown: () => void;
  toggleYearDropdown: () => void;
  isPast: (d: Date) => boolean;
}

export const useCalendarPicker = (): UseCalendarPickerReturn => {
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);

  const monthLabel = useMemo(() => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.toLocaleString('en-US', { month: 'long' });
    return `${m} ${y}`;
  }, [currentMonth]);

  const monthDays = useMemo(() => {
    const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    const days = end.getDate();
    const firstWeekday = start.getDay();
    const grid: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) grid.push(null);
    for (let d = 1; d <= days; d++) grid.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d));
    return grid;
  }, [currentMonth]);

  const years = useMemo(() => {
    const base = new Date().getFullYear();
    return [base, base + 1, base + 2];
  }, []);

  const setMonthIndex = (idx: number) => {
    const d = new Date(currentMonth);
    d.setMonth(idx);
    setCurrentMonth(d);
    setShowMonthDropdown(false);
  };

  const setYearValue = (year: number) => {
    const d = new Date(currentMonth);
    d.setFullYear(year);
    setCurrentMonth(d);
    setShowYearDropdown(false);
  };

  const toggleMonthDropdown = () => {
    setShowMonthDropdown(v => !v);
    setShowYearDropdown(false);
  };
  const toggleYearDropdown = () => {
    setShowYearDropdown(v => !v);
    setShowMonthDropdown(false);
  };

  const isPast = (d: Date) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const dd = new Date(d);
    dd.setHours(0,0,0,0);
    return dd < today;
  };

  return { currentMonth, monthLabel, monthDays, showMonthDropdown, showYearDropdown, years, setMonthIndex, setYearValue, toggleMonthDropdown, toggleYearDropdown, isPast };
};


