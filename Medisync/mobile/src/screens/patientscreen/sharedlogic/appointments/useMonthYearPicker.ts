import { useState, useMemo } from 'react';

export type MonthYear = {
  month: number;
  year: number;
};

export type UseMonthYearPickerReturn = {
  currentMonthYear: MonthYear;
  setCurrentMonthYear: (monthYear: MonthYear) => void;
  showMonthPicker: boolean;
  setShowMonthPicker: (show: boolean) => void;
  showYearPicker: boolean;
  setShowYearPicker: (show: boolean) => void;
  monthNames: string[];
  years: number[];
  handleMonthYearSelect: (month: number, year: number) => void;
  formatMonthYear: (month: number, year: number) => string;
};

export function useMonthYearPicker(initialDate?: Date): UseMonthYearPickerReturn {
  const initialDateObj = initialDate || new Date();
  const [currentMonthYear, setCurrentMonthYear] = useState<MonthYear>({
    month: initialDateObj.getMonth(),
    year: initialDateObj.getFullYear(),
  });
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Generate years for dropdown (current year to future years)
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => 
    Array.from({ length: 10 }, (_, i) => currentYear + i), 
    [currentYear]
  );

  const handleMonthYearSelect = (month: number, year: number) => {
    setCurrentMonthYear({ month, year });
    setShowMonthPicker(false);
    setShowYearPicker(false);
  };

  const formatMonthYear = (month: number, year: number) => {
    return `${monthNames[month].substring(0, 3)} ${year}`;
  };

  return {
    currentMonthYear,
    setCurrentMonthYear,
    showMonthPicker,
    setShowMonthPicker,
    showYearPicker,
    setShowYearPicker,
    monthNames,
    years,
    handleMonthYearSelect,
    formatMonthYear,
  };
}
