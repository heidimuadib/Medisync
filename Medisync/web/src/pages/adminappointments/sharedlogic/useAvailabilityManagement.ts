import { useState, useEffect, useCallback } from 'react';
import api from '../../../services/api';

export interface AvailabilityData {
  date: string;
  isAvailable: boolean | null;
  reason?: string;
  startTime?: string;
  endTime?: string;
}

export interface UseAvailabilityManagementProps {
  doctorId: string;
  isOpen: boolean;
}

export function useAvailabilityManagement({ doctorId, isOpen }: UseAvailabilityManagementProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availability, setAvailability] = useState<AvailabilityData[]>([]);
  const [loading, setLoading] = useState(false);
  const [stagedAvailability, setStagedAvailability] = useState<AvailabilityData[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Format month as YYYY-MM for API
  const formatMonth = useCallback((date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${year}-${month}`;
  }, []);

  // Helper to get today's date as YYYY-MM-DD in local time
  const getTodayString = useCallback(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Get all days in the current month, using local time but ensuring consistent date strings
  const getDaysInMonth = useCallback((date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      // Create date string in YYYY-MM-DD format using local time
      const dateString = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      days.push({
        dateString,
        day
      });
    }
    return days;
  }, []);

  // Fetch availability data for the current month
  const fetchAvailability = useCallback(async () => {
    if (!doctorId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const month = formatMonth(currentMonth);
      const response = await api.get(`/admin/doctor-availability/${doctorId}?month=${month}`);
      setAvailability(response.data.availability || []);
      setStagedAvailability(response.data.availability || []);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('Authentication required. Please log in as an admin.');
      } else {
        setError(`Failed to fetch availability data: ${err.response?.data?.message || err.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [doctorId, currentMonth, formatMonth]);

  // Toggle day locally (unavailable only)
  const toggleDay = useCallback((dateString: string) => {
    setStagedAvailability(prev => {
      const existing = prev.find(item => {
        const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
        return excDate === dateString;
      });
      
      if (existing && existing.isAvailable === false) {
        // Remove from staged (back to default/available)
        return prev.filter(item => {
          const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
          return excDate !== dateString;
        });
      } else {
        // Add new unavailable exception
        return [...prev, { date: dateString, isAvailable: false, reason: 'Marked unavailable by admin' }];
      }
    });
  }, [stagedAvailability]);

  // Compare original and staged to find changes
  const getChanges = useCallback(() => {
    const origMap = new Map(availability.map(a => [typeof a.date === 'string' ? a.date.slice(0, 10) : '', a]));
    const stagedMap = new Map(stagedAvailability.map(a => [typeof a.date === 'string' ? a.date.slice(0, 10) : '', a]));
    const allDates = new Set([...origMap.keys(), ...stagedMap.keys()]);
    const changes: { date: string, isAvailable: boolean | null, startTime?: string, endTime?: string, reason?: string }[] = [];
    
    allDates.forEach(date => {
      const orig = origMap.get(date);
      const staged = stagedMap.get(date);
      
      if (!orig && staged) {
        // New exception added
        changes.push({ 
          date, 
          isAvailable: staged.isAvailable, 
          startTime: staged.startTime,
          endTime: staged.endTime,
          reason: staged.reason
        });
      } else if (orig && !staged) {
        // Exception removed (reset to default)
        changes.push({ date, isAvailable: null });
      } else if (orig && staged) {
        // Check if anything changed
        const hasChanged = 
          orig.isAvailable !== staged.isAvailable ||
          orig.startTime !== staged.startTime ||
          orig.endTime !== staged.endTime ||
          orig.reason !== staged.reason;
        
        if (hasChanged) {
          changes.push({ 
            date, 
            isAvailable: staged.isAvailable, 
            startTime: staged.startTime,
            endTime: staged.endTime,
            reason: staged.reason
          });
        }
      }
    });
    
    return changes;
  }, [availability, stagedAvailability]);

  // Save changes to backend
  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    const changes = getChanges();
    try {
      await api.post(`/admin/doctor-availability/${doctorId}/batch`, { changes });
      await fetchAvailability();
    } catch (err: any) {
      console.error('Error saving availability changes:', err);
      setError(`Failed to save changes: ${err.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  }, [doctorId, getChanges, fetchAvailability]);

  // Get availability status for a specific date
  const getAvailabilityStatus = useCallback((dateString: string) => {
    const exception = stagedAvailability.find(item => {
      const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
      return excDate === dateString;
    });
    if (!exception) return 'default'; // Available by default
    return exception.isAvailable === false ? 'unavailable' : 'default';
  }, [stagedAvailability]);

  // Check if a date has time override
  const hasTimeOverride = useCallback((dateString: string) => {
    const exception = stagedAvailability.find(item => {
      const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
      return excDate === dateString;
    });
    return exception && exception.startTime && exception.endTime;
  }, [stagedAvailability]);

  // Add time-based availability exception
  const addTimeOverride = useCallback((dateString: string, startTime: string, endTime: string, reason?: string) => {
    setStagedAvailability(prev => {
      // Remove existing exception for this date if any
      const filtered = prev.filter(item => {
        const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
        return excDate !== dateString;
      });
      
      // Add new time override exception
      return [...filtered, { 
        date: dateString, 
        isAvailable: true, 
        startTime, 
        endTime, 
        reason: reason || 'Custom time range set by admin' 
      }];
    });
  }, []);

  // Remove time override (reset to default)
  const removeTimeOverride = useCallback((dateString: string) => {
    setStagedAvailability(prev => {
      return prev.filter(item => {
        const excDate = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
        return excDate !== dateString;
      });
    });
  }, []);

  // Handle month navigation
  const handlePrevMonth = useCallback(() => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1));
  }, []);

  // Fetch data when modal opens or month changes
  useEffect(() => {
    if (isOpen && doctorId) {
      fetchAvailability();
    }
  }, [isOpen, doctorId, fetchAvailability]);

  return {
    // State
    currentMonth,
    availability,
    stagedAvailability,
    loading,
    saving,
    error,
    
    // Computed values
    days: getDaysInMonth(currentMonth),
    monthName: currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    firstDayOfWeek: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay(),
    
    // Functions
    toggleDay,
    getAvailabilityStatus,
    hasTimeOverride,
    addTimeOverride,
    removeTimeOverride,
    getChanges,
    handleSave,
    handlePrevMonth,
    handleNextMonth,
    getTodayString,
    
    // Setters
    setError
  };
}
