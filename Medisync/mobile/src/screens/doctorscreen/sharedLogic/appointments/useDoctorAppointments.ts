import { useState, useEffect, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import {
  DoctorAppointment,
  AppointmentStats,
  AppointmentFilters,
  AppointmentStatus,
  UseDoctorAppointmentsReturn,
  AppointmentError,
  AppointmentSortField,
  AppointmentSortOrder
} from './types';
import { appointmentService } from './appointmentService';

interface UseDoctorAppointmentsProps {
  initialFilters?: AppointmentFilters;
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

export const useDoctorAppointments = ({
  initialFilters = {},
  autoRefresh = false,
  refreshInterval = 30000, // 30 seconds
}: UseDoctorAppointmentsProps = {}): UseDoctorAppointmentsReturn => {
  // State
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<AppointmentFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load appointments
  const loadAppointments = useCallback(async (pageNum = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else if (pageNum > 1) {
        setRefreshing(true);
      }

      setError(null);

      const response = await appointmentService.getAppointments(filters, pageNum, 20);
      
      if (reset) {
        setAppointments(response.appointments);
        setStats(response.stats);
      } else {
        setAppointments(prev => [...prev, ...response.appointments]);
      }

      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Error loading appointments:', error);
      
      if (reset) {
        Alert.alert('Error', `Failed to load appointments: ${error.message}`);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  // Refresh appointments
  const refreshAppointments = useCallback(async () => {
    await loadAppointments(1, true);
  }, [loadAppointments]);

  // Load more appointments
  const loadMoreAppointments = useCallback(async () => {
    if (!loading && !refreshing && hasMore) {
      await loadAppointments(page + 1, false);
    }
  }, [loadAppointments, loading, refreshing, hasMore, page]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<AppointmentFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Load appointments when filters change
  useEffect(() => {
    loadAppointments(1, true);
  }, [filters]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshAppointments();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshAppointments]);

  // Memoized filtered appointments
  const filteredAppointments = useMemo(() => {
    let filtered = [...appointments];

    // Apply client-side filters if needed
    if (filters.patientName) {
      const searchTerm = filters.patientName.toLowerCase();
      filtered = filtered.filter(appointment =>
        `${appointment.patient.firstName} ${appointment.patient.lastName}`
          .toLowerCase()
          .includes(searchTerm)
      );
    }

    if (filters.searchQuery) {
      const searchTerm = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(appointment =>
        appointment.patient.firstName.toLowerCase().includes(searchTerm) ||
        appointment.patient.lastName.toLowerCase().includes(searchTerm) ||
        appointment.reasonForVisit?.toLowerCase().includes(searchTerm) ||
        appointment.notes?.toLowerCase().includes(searchTerm)
      );
    }

    return filtered;
  }, [appointments, filters]);

  return {
    appointments: filteredAppointments,
    stats,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    refreshAppointments,
    loadMoreAppointments,
    hasMore,
  };
};

// Hook for appointment statistics only
export const useAppointmentStats = () => {
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const statsData = await appointmentService.getAppointmentStats();
      setStats(statsData);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Error loading appointment stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    loading,
    error,
    refreshStats: loadStats,
  };
};

// Hook for today's appointments
export const useTodaysAppointments = () => {
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadTodaysAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const todaysAppointments = await appointmentService.getTodaysAppointments();
      setAppointments(todaysAppointments);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Error loading today\'s appointments:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTodaysAppointments();
  }, [loadTodaysAppointments]);

  return {
    appointments,
    loading,
    error,
    refreshTodaysAppointments: loadTodaysAppointments,
  };
};

// Hook for upcoming appointments
export const useUpcomingAppointments = () => {
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadUpcomingAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const upcomingAppointments = await appointmentService.getUpcomingAppointments();
      setAppointments(upcomingAppointments);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Error loading upcoming appointments:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUpcomingAppointments();
  }, [loadUpcomingAppointments]);

  return {
    appointments,
    loading,
    error,
    refreshUpcomingAppointments: loadUpcomingAppointments,
  };
};
