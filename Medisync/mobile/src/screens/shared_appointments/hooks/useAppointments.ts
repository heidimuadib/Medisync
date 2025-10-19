import { useState, useEffect, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useAppointmentContext } from '../context';
import {
  BaseAppointment,
  DoctorAppointment,
  PatientAppointment,
  StaffAppointment,
  AppointmentStats,
  AppointmentFilters,
  DoctorAppointmentFilters,
  PatientAppointmentFilters,
  StaffAppointmentFilters,
  AppointmentError,
  UseAppointmentsReturn,
  UserRole
} from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';

// Base hook interface
interface UseAppointmentsProps {
  userRole: UserRole;
  initialFilters?: AppointmentFilters;
  autoRefresh?: boolean;
  refreshInterval?: number;
  initialLoad?: boolean;
}

// Doctor appointments hook
export const useDoctorAppointments = (
  initialFilters: DoctorAppointmentFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number } = {}
): UseAppointmentsReturn<DoctorAppointment, DoctorAppointmentFilters> => {
  const { autoRefresh = false, refreshInterval = 30000 } = options;
  const { setRefreshCallback } = useAppointmentContext();
  
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<DoctorAppointmentFilters>(initialFilters);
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

      const response = await appointmentService.getDoctorAppointments(filters, pageNum, 20);
      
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
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  // Refresh appointments
  const refreshAppointments = useCallback(async () => {
    await loadAppointments(1, true);
  }, [loadAppointments]);

  // Register refresh callback with context for socket events
  useEffect(() => {
    setRefreshCallback(refreshAppointments);
  }, [setRefreshCallback, refreshAppointments]);

  // Load more appointments
  const loadMoreAppointments = useCallback(async () => {
    if (!loading && !refreshing && hasMore) {
      await loadAppointments(page + 1, false);
    }
  }, [loadAppointments, loading, refreshing, hasMore, page]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<DoctorAppointmentFilters>) => {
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

    // Apply client-side date range if provided (ensure UI filter always respected)
    const { dateFrom, dateTo } = filters as any;
    if (dateFrom && dateTo) {
      filtered = filtered.filter(appt => {
        const d = appt.appointmentDate;
        return d >= dateFrom && d <= dateTo;
      });
    }

    // Filter out pending appointments for doctors - only show approved ones
    filtered = filtered.filter(appointment => 
      appointment.status !== 'PENDING' && appointment.status !== 'REJECTED'
    );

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

// Patient appointments hook
export const usePatientAppointments = (
  initialFilters: PatientAppointmentFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number; initialLoad?: boolean } = {}
): UseAppointmentsReturn<PatientAppointment, PatientAppointmentFilters> => {
  const { autoRefresh = false, refreshInterval = 30000, initialLoad = true } = options;
  
  // Get context for optimistic updates
  const { appointments: contextAppointments, setRefreshCallback, clearAppointments } = useAppointmentContext();
  
  const [serverAppointments, setServerAppointments] = useState<PatientAppointment[]>([]);
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<PatientAppointmentFilters>(initialFilters);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  
  // Use server appointments as primary source, context for optimistic updates only
  const appointments = useMemo(() => {
    // Only use context appointments if they're not already in server appointments
    const serverIds = new Set(serverAppointments.map(apt => apt.id));
    const optimisticOnly = contextAppointments.filter(apt => !serverIds.has(apt.id));
    
    return [...optimisticOnly, ...serverAppointments];
  }, [contextAppointments, serverAppointments]);

  // Sync internal filters with prop changes
  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  // Load appointments
  const loadAppointments = useCallback(async (page = 1, reset = false) => {
    try {
      setLoading(true);
      setError(null);

      const response = await appointmentService.getPatientAppointments(filters, page, 20);
      
      if (reset || page === 1) {
        setServerAppointments(response.appointments);
        // Clear optimistic updates when fresh data loads
        clearAppointments();
      } else {
        setServerAppointments(prev => [...prev, ...response.appointments]);
      }

      setStats(response.stats ?? {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        noShow: 0,
        inProgress: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        todayCount: 0,
        thisWeekCount: 0,
      });
      setHasMore(response.pagination ? page < response.pagination.totalPages : false);
      setCurrentPage(page);
    } catch (err) {
      setError(err as AppointmentError);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Refresh appointments
  const refreshAppointments = useCallback(async () => {
    await loadAppointments(1, true);
  }, [loadAppointments]);

  // Register refresh callback with context for socket events
  useEffect(() => {
    setRefreshCallback(refreshAppointments);
  }, [setRefreshCallback, refreshAppointments]);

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

  // Load appointments when filters change
  useEffect(() => {
    loadAppointments(1, true);
  }, [filters, loadAppointments]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      refreshAppointments();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshAppointments]);

  return {
    appointments,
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

// Staff appointments hook
export const useStaffAppointments = (
  initialFilters: StaffAppointmentFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number } = {}
): UseAppointmentsReturn<StaffAppointment, StaffAppointmentFilters> => {
  const { autoRefresh = false, refreshInterval = 30000 } = options;
  
  // Get context for refresh callback registration
  const { setRefreshCallback } = useAppointmentContext();
  
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    inProgress: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<StaffAppointmentFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load appointments
  const loadAppointments = useCallback(async (pageNum = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      }

      setError(null);

      const response = await appointmentService.getStaffAppointments(filters, pageNum, 20);
      
      if (reset || pageNum === 1) {
        setAppointments(response.appointments);
      } else {
        setAppointments(prev => [...prev, ...response.appointments]);
      }

      setStats(response.stats ?? {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        noShow: 0,
        inProgress: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        todayCount: 0,
        thisWeekCount: 0,
      });
      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Sync internal filters when caller updates them
  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  // Refresh appointments
  const refreshAppointments = useCallback(async () => {
    await loadAppointments(1, true);
  }, [loadAppointments]);

  // Register refresh callback with context for socket events
  useEffect(() => {
    setRefreshCallback(refreshAppointments);
  }, [setRefreshCallback, refreshAppointments]);

  // Load more appointments
  const loadMoreAppointments = useCallback(async () => {
    if (!loading && hasMore) {
      await loadAppointments(page + 1, false);
    }
  }, [loadAppointments, loading, hasMore, page]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<StaffAppointmentFilters>) => {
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

  return {
    appointments,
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

// Specialized hooks for specific data
export const useTodaysAppointments = (userRole: UserRole) => {
  const [appointments, setAppointments] = useState<BaseAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadTodaysAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let todaysAppointments: BaseAppointment[] = [];
      
      switch (userRole) {
        case UserRole.DOCTOR:
          todaysAppointments = await appointmentService.getTodaysDoctorAppointments();
          break;
        case UserRole.PATIENT:
          // For patients, we can use the regular appointments with today filter
          const response = await appointmentService.getPatientAppointments({
            dateFrom: new Date().toISOString().split('T')[0],
            dateTo: new Date().toISOString().split('T')[0],
          });
          todaysAppointments = response.appointments;
          break;
        case UserRole.STAFF:
          // For staff, we can use the regular appointments with today filter
          const staffResponse = await appointmentService.getStaffAppointments({
            dateFrom: new Date().toISOString().split('T')[0],
            dateTo: new Date().toISOString().split('T')[0],
          });
          todaysAppointments = staffResponse.appointments;
          break;
      }
      
      setAppointments(todaysAppointments);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => {
    loadTodaysAppointments();
  }, [loadTodaysAppointments]);

  return {
    appointments,
    loading,
    error,
    refresh: loadTodaysAppointments,
  };
};

export const useNextAppointment = (userRole: UserRole) => {
  const [appointment, setAppointment] = useState<BaseAppointment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadNextAppointment = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let nextAppointment: BaseAppointment | null = null;
      
      if (userRole === UserRole.DOCTOR) {
        nextAppointment = await appointmentService.getNextDoctorAppointment();
      }
      // For patients and staff, we can implement similar logic if needed
      
      setAppointment(nextAppointment);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => {
    loadNextAppointment();
  }, [loadNextAppointment]);

  return {
    appointment,
    loading,
    error,
    refresh: loadNextAppointment,
  };
};

export const usePendingAppointments = () => {
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);

  const loadPendingAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const pendingAppointments = await appointmentService.getPendingAppointments();
      setAppointments(pendingAppointments);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPendingAppointments();
  }, [loadPendingAppointments]);

  return {
    appointments,
    loading,
    error,
    refresh: loadPendingAppointments,
  };
};
