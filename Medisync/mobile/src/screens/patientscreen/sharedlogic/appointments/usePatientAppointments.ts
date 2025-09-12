import { useState, useEffect, useCallback, useRef } from 'react';
import {
  PatientAppointment,
  PatientAppointmentStats,
  PatientAppointmentFilters,
  PatientAppointmentError,
  UsePatientAppointmentsReturn,
  AppointmentStatus
} from './types';
import { patientAppointmentService } from './appointmentService';

interface UsePatientAppointmentsOptions {
  initialFilters?: PatientAppointmentFilters;
  autoRefresh?: boolean;
  refreshInterval?: number;
  initialLoad?: boolean;
}

export const usePatientAppointments = (options: UsePatientAppointmentsOptions = {}): UsePatientAppointmentsReturn => {
  const {
    initialFilters = {},
    autoRefresh = false,
    refreshInterval = 30000,
    initialLoad = true
  } = options;

  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const defaultStats: PatientAppointmentStats = {
    total: 0,
    upcoming: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    todayCount: 0,
    thisWeekCount: 0
  };
  const [stats, setStats] = useState<PatientAppointmentStats>(defaultStats);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);
  const [filters, setFilters] = useState<PatientAppointmentFilters>(initialFilters);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef(true);

  // Load appointments
  const loadAppointments = useCallback(async (page = 1, reset = false) => {
    try {
      setLoading(true);
      setError(null);

      const response = await patientAppointmentService.getAppointments(filters, page, 20);
      // Debug: trace appointments payload length for diagnostics
      try { console.log('[usePatientAppointments] page', page, 'reset', reset, 'count', response.appointments?.length); } catch {}
      
      if (reset || page === 1) {
        setAppointments(response.appointments);
      } else {
        setAppointments(prev => [...prev, ...response.appointments]);
      }

      setStats(response.stats ?? defaultStats);
      setHasMore(response.pagination ? page < response.pagination.totalPages : false);
      setCurrentPage(page);
    } catch (err) {
      setError(err as PatientAppointmentError);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Refresh appointments
  const refreshAppointments = useCallback(async () => {
    await loadAppointments(1, true);
  }, [loadAppointments]);

  // Load more appointments
  const loadMoreAppointments = useCallback(async () => {
    if (hasMore && !loading) {
      await loadAppointments(currentPage + 1, false);
    }
  }, [hasMore, loading, currentPage, loadAppointments]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<PatientAppointmentFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setCurrentPage(1);
    setHasMore(true);
  }, []);

  // Set up auto refresh
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshIntervalRef.current = setInterval(() => {
        refreshAppointments();
      }, refreshInterval);

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, refreshAppointments]);

  // Load appointments when filters change
  useEffect(() => {
    if (isInitialLoadRef.current && initialLoad) {
      isInitialLoadRef.current = false;
      loadAppointments(1, true);
    } else if (!isInitialLoadRef.current) {
      loadAppointments(1, true);
    }
  }, [filters, loadAppointments, initialLoad]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  return {
    appointments,
    stats,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  };
};

// Hook for getting today's appointments
export const useTodaysAppointments = () => {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);

  const loadTodaysAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await patientAppointmentService.getTodaysAppointments();
      setAppointments(data);
    } catch (err) {
      setError(err as PatientAppointmentError);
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
    refresh: loadTodaysAppointments
  };
};

// Hook for getting upcoming appointments
export const useUpcomingAppointments = () => {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);

  const loadUpcomingAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await patientAppointmentService.getUpcomingAppointments();
      setAppointments(data);
    } catch (err) {
      setError(err as PatientAppointmentError);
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
    refresh: loadUpcomingAppointments
  };
};

// Hook for getting next appointment
export const useNextAppointment = () => {
  const [appointment, setAppointment] = useState<PatientAppointment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);

  const loadNextAppointment = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await patientAppointmentService.getNextAppointment();
      setAppointment(data);
    } catch (err) {
      setError(err as PatientAppointmentError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNextAppointment();
  }, [loadNextAppointment]);

  return {
    appointment,
    loading,
    error,
    refresh: loadNextAppointment
  };
};

// Hook for getting appointments by status
export const useAppointmentsByStatus = (status: AppointmentStatus) => {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);

  const loadAppointmentsByStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await patientAppointmentService.getAppointmentsByStatus(status);
      setAppointments(data);
    } catch (err) {
      setError(err as PatientAppointmentError);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadAppointmentsByStatus();
  }, [loadAppointmentsByStatus]);

  return {
    appointments,
    loading,
    error,
    refresh: loadAppointmentsByStatus
  };
};

