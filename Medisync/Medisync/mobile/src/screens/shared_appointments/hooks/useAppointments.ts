import { useState, useCallback, useEffect, useMemo, useLayoutEffect, useRef } from 'react';
import { Alert, InteractionManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { useAppointmentSocket } from './useAppointmentSocket';

// Cache constants for doctor appointments
const DOCTOR_CACHE_KEY_PREFIX = 'doctor_appointments_';
const CACHE_EXPIRY_MS = 1000 * 60 * 5; // 5 minutes cache

interface DoctorCachedData {
  appointments: DoctorAppointment[];
  stats: AppointmentStats;
  filters: DoctorAppointmentFilters;
  timestamp: number;
  page: number;
  hasMore: boolean;
}

// Module-level memory cache for instant synchronous access
const doctorMemoryCache = new Map<string, DoctorCachedData>();

// Get cache key from filters
function getDoctorCacheKey(filters: DoctorAppointmentFilters): string {
  const status = filters.status || '';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';
  const patientName = filters.patientName || '';
  const searchQuery = filters.searchQuery || '';
  return `${DOCTOR_CACHE_KEY_PREFIX}${status}_${dateFrom}_${dateTo}_${patientName}_${searchQuery}`;
}

// Get "all months" cache key (for card view - no date filters)
function getAllMonthsCacheKey(filters: DoctorAppointmentFilters): string {
  const status = filters.status || '';
  const patientName = filters.patientName || '';
  const searchQuery = filters.searchQuery || '';
  // No dateFrom/dateTo - this represents "all months"
  return `${DOCTOR_CACHE_KEY_PREFIX}${status}__${patientName}_${searchQuery}`;
}

// Synchronous cache getter (memory cache)
function getDoctorCachedDataSync(cacheKey: string): DoctorCachedData | undefined {
  const cached = doctorMemoryCache.get(cacheKey);
  if (!cached) return undefined;
  
  const isExpired = Date.now() - cached.timestamp > CACHE_EXPIRY_MS;
  if (isExpired) {
    doctorMemoryCache.delete(cacheKey);
    return undefined;
  }
  return cached;
}

// Async cache getter (checks AsyncStorage)
async function getDoctorCachedData(cacheKey: string): Promise<DoctorCachedData | undefined> {
  try {
    // Check memory cache first
    const memoryCached = getDoctorCachedDataSync(cacheKey);
    if (memoryCached) return memoryCached;

    // Fallback to AsyncStorage
    const cached = await AsyncStorage.getItem(cacheKey);
    if (!cached) return undefined;

    const data: DoctorCachedData = JSON.parse(cached);
    const isExpired = Date.now() - data.timestamp > CACHE_EXPIRY_MS;

    if (isExpired) {
      await AsyncStorage.removeItem(cacheKey);
      return undefined;
    }

    // Store in memory cache
    doctorMemoryCache.set(cacheKey, data);
    return data;
  } catch {
    return undefined;
  }
}

// Save to cache
async function saveDoctorCache(cacheKey: string, data: Partial<DoctorCachedData>): Promise<void> {
  try {
    const timestamp = Date.now();
    const cacheData: DoctorCachedData = {
      appointments: data.appointments || [],
      stats: data.stats || {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        noShow: 0,
        inProgress: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        rescheduled: 0,
        expired: 0,
        todayCount: 0,
        thisWeekCount: 0,
      },
      filters: data.filters || {},
      timestamp,
      page: data.page || 1,
      hasMore: data.hasMore ?? false,
    };

    // Store in memory cache immediately
    doctorMemoryCache.set(cacheKey, cacheData);

    // Also save to AsyncStorage
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch {
    // Ignore cache errors
  }
}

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
  const { appointments: contextAppointments, setRefreshCallback } = useAppointmentContext();
  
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
    rescheduled: 0,
    expired: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<DoctorAppointmentFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cacheLoaded, setCacheLoaded] = useState(false);

  // Memory cache for instant stats switching
  const masterAppointmentsRef = useRef<DoctorAppointment[]>([]);
  const lastStableStatsRef = useRef<AppointmentStats | null>(null);
  const cacheRef = useRef<Record<string, DoctorAppointment[]>>({});
  const prevFiltersRef = useRef(filters);

  // Get cache key from current filters
  const cacheKey = useMemo(() => getDoctorCacheKey(filters), [filters]);
  
  // Get "all months" cache key (for card view prefetching)
  const allMonthsCacheKey = useMemo(() => getAllMonthsCacheKey(filters), [filters]);
  
  // Track if we're in calendar view (has date filter) for prefetching logic
  const hasDateFilter = useMemo(() => !!(filters.dateFrom && filters.dateTo), [filters.dateFrom, filters.dateTo]);

  // Load appointments
  const loadAppointments = useCallback(async (pageNum = 1, reset = false, skipLoading = false, targetFilters?: DoctorAppointmentFilters, targetCacheKey?: string) => {
    try {
      const actualFilters = targetFilters || filters;
      const actualCacheKey = targetCacheKey || cacheKey;
      
      if (reset && !skipLoading) {
        setLoading(true);
        setPage(1);
      } else if (pageNum > 1) {
        setRefreshing(true);
      }

      setError(null);

      // Use pagination: fetch only 20 records per page for fast initial load
      // But if date filters are present (Calendar view), we need to load ALL to avoid missing data
      const limit = hasDateFilter ? 1000 : 20;
      const response = await appointmentService.getDoctorAppointments(actualFilters, pageNum, limit);
      
      if (reset) {
        setAppointments(response.appointments);
        setStats(response.stats);
        
        // Master cache for instant client-side filtering (only if no status filter applied)
        if (!actualFilters.status) {
          masterAppointmentsRef.current = response.appointments;
        } else if (masterAppointmentsRef.current.length === 0) {
          // If we haven't loaded "all" yet, but we're loading a status, don't fill master yet
        }

        // Save to cache after successful fetch
        await saveDoctorCache(actualCacheKey, {
          appointments: response.appointments,
          stats: response.stats,
          filters: actualFilters,
          page: pageNum,
          hasMore: response.pagination ? pageNum < response.pagination.totalPages : false,
        });
        
        if (response.stats && response.stats.total >= 0) {
          lastStableStatsRef.current = response.stats;
        }
      } else {
        setAppointments(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const newAppointments = response.appointments.filter(a => !existingIds.has(a.id));
          const merged = [...prev, ...newAppointments];
          if (!actualFilters.status) {
            masterAppointmentsRef.current = merged;
          }
          return merged;
        });
      }

      // Set hasMore based on pagination response
      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);

      // Update memory cache
      if (reset || pageNum === 1) {
        const statusKey = actualFilters.status || 'ALL';
        cacheRef.current[statusKey as string] = response.appointments;
      }
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, cacheKey]);

  // Refresh appointments
  const refreshAppointments = useCallback(async (silent = true) => {
    // If silent, we skip the main loading state but still update the data
    await loadAppointments(1, true, silent);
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
  
  // Prefetch "all months" data in background when in calendar view
  const prefetchAllMonths = useCallback(async () => {
    try {
      // Create filters without date range (all months)
      const allMonthsFilters: DoctorAppointmentFilters = {
        ...filters,
        dateFrom: undefined,
        dateTo: undefined,
      };
      
      // Check if we already have fresh "all months" cache
      const cached = getDoctorCachedDataSync(allMonthsCacheKey);
      if (cached && (Date.now() - cached.timestamp < CACHE_EXPIRY_MS)) {
        // Already have fresh cache, no need to prefetch
        return;
      }
      
      // Prefetch in background (silent, no loading state)
      // Only fetch first 10 items for initial prefetch - reduces load time and memory
      // More items will load on scroll via lazy loading
      const limit = 10; // Lightweight prefetch - only what's likely visible
      const response = await appointmentService.getDoctorAppointments(allMonthsFilters, 1, limit);
      
      // Save to "all months" cache
      await saveDoctorCache(allMonthsCacheKey, {
        appointments: response.appointments,
        stats: response.stats,
        filters: allMonthsFilters,
        page: 1,
        hasMore: response.pagination ? 1 < response.pagination.totalPages : false,
      });
    } catch (err) {
      // Silently fail - prefetch shouldn't affect UI
    }
  }, [filters, allMonthsCacheKey]);

  // Load cached data on mount - SIMPLE: Only load on initial mount, not on filter changes
  useLayoutEffect(() => {
    // If we already have appointments, don't reload (switching tabs doesn't need reload)
    if (appointments.length > 0) {
      return;
    }

    let mounted = true;

    // Check sync cache first (instant)
    const syncCached = getDoctorCachedDataSync(cacheKey);
    
    if (syncCached && syncCached.appointments.length > 0) {
      setAppointments(syncCached.appointments);
      setStats(syncCached.stats);
      setPage(syncCached.page);
      setHasMore(syncCached.hasMore);
      setLoading(false);
      setCacheLoaded(true);
      
      // Refresh in background - use InteractionManager to not block UI
      InteractionManager.runAfterInteractions(() => {
        if (!mounted) return;
        loadAppointments(1, true, true).catch(() => {});
      });
      return;
    }

    // Check AsyncStorage (background, non-blocking)
    setCacheLoaded(false);
    getDoctorCachedData(cacheKey)
      .then((cached) => {
        if (!mounted) return;
        
        if (cached && cached.appointments.length > 0) {
          setAppointments(cached.appointments);
          setStats(cached.stats);
          setPage(cached.page);
          setHasMore(cached.hasMore);
          setLoading(false);
          setCacheLoaded(true);
          
          // Refresh in background - defer to not block UI
          InteractionManager.runAfterInteractions(() => {
            loadAppointments(1, true, true).catch(() => {});
          });
        } else {
          setCacheLoaded(true);
          // Load fresh data - defer to not block initial render
          InteractionManager.runAfterInteractions(() => {
            loadAppointments(1, true, true);
          });
        }
      })
      .catch(() => {
        if (mounted) {
          setCacheLoaded(true);
          InteractionManager.runAfterInteractions(() => {
            loadAppointments(1, true, true);
          });
        }
      });

    return () => {
      mounted = false;
    };
  }, []); // Only run on mount, not on filter changes

  // Sync internal filters with prop changes - OPTIMIZED: Defer heavy work
  useLayoutEffect(() => {
    // Skip if filters are the same (no work needed) - prevents unnecessary re-renders
    if (filters.dateFrom === initialFilters.dateFrom && 
        filters.dateTo === initialFilters.dateTo &&
        filters.status === initialFilters.status &&
        filters.searchQuery === initialFilters.searchQuery) {
      return;
    }
    
    // Update filters immediately (instant UI update)
    setFilters(initialFilters);
    setLoading(false);
    
    // Defer any heavy computations after UI update
    InteractionManager.runAfterInteractions(() => {
      // Any additional filter-related work can go here if needed
    });
  }, [initialFilters.dateFrom, initialFilters.dateTo, initialFilters.status, initialFilters.searchQuery]);
  
  // Handle instant stats switching via memory cache
  useEffect(() => {
    // Check if only status changed
    const isStatusOnlyChange = 
      prevFiltersRef.current.status !== filters.status &&
      prevFiltersRef.current.dateFrom === filters.dateFrom &&
      prevFiltersRef.current.dateTo === filters.dateTo &&
      prevFiltersRef.current.searchQuery === filters.searchQuery;

    if (isStatusOnlyChange) {
      // OPTIMIZATION: If we have master data (the "All" filter for this month), 
      // don't re-fetch. The allAppointments useMemo will filter it instantly.
      if (masterAppointmentsRef.current.length > 0) {
        setLoading(false); // Instant switch
      } else {
        const silent = appointments.length > 0;
        loadAppointments(1, true, silent);
      }
    } else {
      // Broad filter change (dates, search, etc.)
      const isDateChange = prevFiltersRef.current.dateFrom !== filters.dateFrom || 
                          prevFiltersRef.current.dateTo !== filters.dateTo;
      
      const hasActuallyChanged = 
        prevFiltersRef.current.dateFrom !== filters.dateFrom ||
        prevFiltersRef.current.dateTo !== filters.dateTo ||
        prevFiltersRef.current.status !== filters.status ||
        prevFiltersRef.current.searchQuery !== filters.searchQuery;

      if (hasActuallyChanged) {
        const silent = appointments.length > 0 && !isDateChange;
        loadAppointments(1, true, silent);
      }
    }

    prevFiltersRef.current = filters;
  }, [filters, loadAppointments, appointments.length]);

  // Prefetch data for inactive tab - OPTIMIZED: Prefetch both directions
  useEffect(() => {
    // Prefetch "all months" when in calendar view (for card view switch)
    if (hasDateFilter) {
      InteractionManager.runAfterInteractions(() => {
        prefetchAllMonths().catch(() => {});
      });
    }
    
    // Prefetch current month when in card view (for calendar view switch)
    // This ensures calendar view is ready when switching to it
    if (!hasDateFilter && appointments.length > 0) {
      InteractionManager.runAfterInteractions(() => {
        // Prefetch current month data silently
        const today = new Date();
        const y = today.getFullYear();
        const m = today.getMonth();
        const firstDay = `${y}-${String(m + 1).padStart(2, '0')}-01`;
        const lastDay = new Date(y, m + 1, 0).toISOString().split('T')[0];
        
        const monthFilters: DoctorAppointmentFilters = {
          ...filters,
          dateFrom: firstDay,
          dateTo: lastDay,
        };
        const monthCacheKey = getDoctorCacheKey(monthFilters);
        
        // Check if we already have this month's data
        const cached = getDoctorCachedDataSync(monthCacheKey);
        if (!cached || cached.appointments.length === 0) {
          // Silently prefetch current month
          loadAppointments(1, true, true, monthFilters, monthCacheKey).catch(() => {});
        }
      });
    }
  }, [hasDateFilter, appointments.length, filters, prefetchAllMonths, loadAppointments]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<DoctorAppointmentFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshAppointments();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshAppointments]);

  // Memoized filtered appointments with optimistic merge
  const allAppointments = useMemo(() => {
    // Only use context appointments if they're not already in server appointments
    // or if they have a status override
    const contextMap = new Map(contextAppointments.map(apt => [apt.id, apt]));
    const serverIds = new Set(appointments.map(apt => apt.id));
    
    const optimisticOnly = contextAppointments
      .filter(apt => !serverIds.has(apt.id))
      .map(apt => apt as unknown as DoctorAppointment);

    // If we have a status filter, use the master cache for filtering if available
    // Master cache contains "All" appointments for the month
    const sourceData = (masterAppointmentsRef.current.length > 0) 
      ? masterAppointmentsRef.current 
      : appointments;

    const merged = sourceData.map(apt => {
      const contextApt = contextMap.get(apt.id);
      if (contextApt) {
        return { ...apt, ...contextApt } as DoctorAppointment;
      }
      return apt;
    });

    let filtered = [...optimisticOnly, ...merged];

    // Apply client-side date range if provided (ensure UI filter always respected)
    const { dateFrom, dateTo } = filters as any;
    if (dateFrom && dateTo) {
      filtered = filtered.filter(appt => {
        const d = appt.appointmentDate;
        return d >= dateFrom && d <= dateTo;
      });
    }

    // Apply status filter if one is selected
    if (filters.status === 'REJECTED,CANCELLED') {
      filtered = filtered.filter(a => {
        const s = String(a.status).toUpperCase();
        return s === 'REJECTED' || s === 'CANCELLED';
      });
    } else if (filters.status === 'SCHEDULED,APPROVED') {
      // "Sched"/"Upcoming" includes both SCHEDULED and APPROVED
      filtered = filtered.filter(a => {
        const s = String(a.status).toUpperCase();
        return s === 'SCHEDULED' || s === 'APPROVED';
      });
    } else if (filters.status) {
      const targetStatus = String(filters.status).toUpperCase();
      filtered = filtered.filter(a => String(a.status).toUpperCase() === targetStatus);
    } else {
      // DEFAULT VIEW (no status selected)
      filtered = filtered.filter(appointment => {
        // Hide Pending/Rejected by default in the overview
        if (appointment.status === 'PENDING' || appointment.status === 'REJECTED') {
          return false;
        }
        
        // Show terminal or non-primary statuses only if previously approved
        const wasApproved = !!appointment.was_approved;
        const statusRequireApproval = ['CANCELLED', 'NO_SHOW', 'RESCHEDULED'];
        
        if (statusRequireApproval.includes(appointment.status) && !wasApproved) {
          return false;
        }
        return true;
      });
    }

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
        appointment.patient?.firstName?.toLowerCase().includes(searchTerm) ||
        appointment.patient?.lastName?.toLowerCase().includes(searchTerm) ||
        appointment.reasonForVisit?.toLowerCase().includes(searchTerm) ||
        appointment.notes?.toLowerCase().includes(searchTerm)
      );
    }

    return filtered;
  }, [appointments, contextAppointments, filters]);

  // Adjust stats based on optimistic updates
  const adjustedStats = useMemo(() => {
    // Determine base stats - use stable ref if currently loading to prevent flickering to 0
    let baseStats: AppointmentStats;
    if (loading && lastStableStatsRef.current) {
        baseStats = { ...lastStableStatsRef.current };
    } else {
        baseStats = { ...stats };
    }
    
    const serverMap = new Map(appointments.map(a => [a.id, a]));
    
    contextAppointments.forEach(contextApt => {
      const serverApt = serverMap.get(String(contextApt.id));
      if (serverApt && contextApt.status !== serverApt.status) {
        const oldKey = serverApt.status.toLowerCase() as keyof AppointmentStats;
        const newKey = contextApt.status.toLowerCase() as keyof AppointmentStats;
        if (typeof baseStats[oldKey] === 'number') baseStats[oldKey] = Math.max(0, (baseStats[oldKey] as number) - 1);
        if (typeof baseStats[newKey] === 'number') baseStats[newKey] = (baseStats[newKey] as number) + 1;
      }
    });
    
    // Ensure lastStableStats stays updated
    if (baseStats.total > 0 || (stats && stats.total > 0)) {
        lastStableStatsRef.current = baseStats;
    }

    return baseStats;
  }, [stats, contextAppointments, appointments, loading]);

  return {
    appointments: allAppointments,
    stats: adjustedStats,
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
    rescheduled: 0,
    expired: 0,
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
  const loadAppointments = useCallback(async (page = 1, reset = false, skipLoading = false) => {
    try {
      if (!skipLoading) {
        setLoading(true);
      }
      setError(null);

      const response = await appointmentService.getPatientAppointments(filters, page, 20);
      
      if (reset || page === 1) {
        setServerAppointments(response.appointments);
        // Clear optimistic updates when fresh data loads
        clearAppointments();
      } else {
        setServerAppointments(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const newAppointments = response.appointments.filter(a => !existingIds.has(a.id));
          return [...prev, ...newAppointments];
        });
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
  const refreshAppointments = useCallback(async (silent = true) => {
    // If silent, we skip the main loading state but still update the data
    await loadAppointments(1, true, silent);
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
  options: { autoRefresh?: boolean; refreshInterval?: number; statsScope?: { dateFrom: string, dateTo: string } } = {}
): UseAppointmentsReturn<StaffAppointment, StaffAppointmentFilters> => {
  const { autoRefresh = false, refreshInterval = 30000, statsScope } = options;
  
  // Get context for refresh callback registration
  const { appointments: contextAppointments, setRefreshCallback } = useAppointmentContext();
  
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
    rescheduled: 0,
    expired: 0,
    todayCount: 0,
    thisWeekCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppointmentError | null>(null);
  const [filters, setFilters] = useState<StaffAppointmentFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load appointments
  const loadAppointments = useCallback(async (pageNum = 1, reset = false, skipLoading = false) => {
    try {
      if (reset && !skipLoading) {
        setLoading(true);
        setPage(1);
      }

      setError(null);

      // BROAD STATS FETCH (Header Cards)
      // Prioritize explicit statsScope from options (Master Time Scope).
      // Use null/undefined checks to allow empty strings ('') for overall stats.
      const today = new Date().toISOString().split('T')[0];
      const statsDateFrom = statsScope?.dateFrom ?? filters.dateFrom ?? today;
      const statsDateTo = statsScope?.dateTo ?? filters.dateTo ?? today;

      // Prevent backend failure on combined statuses and prepare for master caching
      const apiFilters = { ...filters };
      // Clear multi-status strings or empty status — the backend only accepts single status values
      if (!apiFilters.status || (apiFilters.status.includes(',') && apiFilters.status !== 'REJECTED,CANCELLED')) {
        apiFilters.status = undefined;
      }
      if (apiFilters.status === 'REJECTED,CANCELLED') {
        apiFilters.status = undefined;
      }

      const [response, filteredStats] = await Promise.all([
        appointmentService.getStaffAppointments(apiFilters, pageNum, 500),
        (pageNum === 1 || reset) 
          ? appointmentService.getStaffAppointmentStats(statsDateFrom, statsDateTo)
              .catch(err => {
                console.warn('[useStaffAppointments] Broad stats fetch failed:', err.message);
                return null;
              })
          : Promise.resolve(null)
      ]);
      
      if (reset || pageNum === 1) {
        setAppointments(response.appointments);
        
        // BEST UX LOGIC: Header cards must prioritize the broad Month/Year context (e.g. March)
        // even when the appointment list is narrowed by a sub-filter like 'Today'.
        if (filteredStats) {
          // SAFETY NET: If the broad stats fetch returned 0 but our newly fetched 
          // list page has cards, use the higher counts to prevent "Flashing 0" bugs.
          const pagePending = response.appointments.filter(a => a.status === 'PENDING').length;
          const pageApproved = response.appointments.filter(a => a.status === 'APPROVED').length;
          const pageRejected = response.appointments.filter(a => a.status === 'REJECTED').length;
          const pageCancelled = response.appointments.filter(a => a.status === 'CANCELLED').length;

          const safeStats: AppointmentStats = {
            ...filteredStats,
            total: Math.max(filteredStats.total || 0, response.appointments.length),
            pending: Math.max(filteredStats.pending || 0, pagePending),
            approved: Math.max(filteredStats.approved || 0, pageApproved),
            rejected: Math.max(filteredStats.rejected || 0, pageRejected),
            cancelled: Math.max(filteredStats.cancelled || 0, pageCancelled),
            todayCount: Math.max(filteredStats.todayCount || 0, response.appointments.filter(a => {
              const today = new Date().toISOString().split('T')[0];
              return a.appointmentDate === today;
            }).length)
          };
          setStats(safeStats);
        } else if (!stats.total && response.stats) {
          // Minimal fallback only if filteredStats fails AND we have no data yet
          setStats(response.stats as any);
        }
      } else {
        setAppointments(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const newAppointments = response.appointments.filter(a => !existingIds.has(a.id));
          return [...prev, ...newAppointments];
        });
      }

      // NOTE: Do NOT call setStats(response.stats) here — response.stats comes from
      // getStaffAppointments(filters) which is STATUS-FILTERED. The correct overall
      // stats were already set above from filteredStats or response.stats (lines 755-770).
      // Calling setStats again here was the root cause of the "Total always wrong" bug.
      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);

      // Update memory cache using date-aware keys
      if (reset || pageNum === 1) {
        const dateKey = `${filters.dateFrom}_${filters.dateTo}`;
        const statusKey = filters.status || 'ALL';
        cacheRef.current[`${dateKey}_${statusKey}`] = response.appointments;
      }
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [filters, statsScope]);

  // Memory cache for instant stats switching
  const cacheRef = useRef<Record<string, StaffAppointment[]>>({});
  const prevFiltersRef = useRef(filters);

  // Sync internal filters when caller updates them
  useLayoutEffect(() => {
    if (initialFilters.dateFrom === filters.dateFrom && 
        initialFilters.dateTo === filters.dateTo &&
        initialFilters.status === filters.status &&
        initialFilters.searchQuery === filters.searchQuery) {
      return;
    }
    setFilters(initialFilters);
  }, [initialFilters.dateFrom, initialFilters.dateTo, initialFilters.status, initialFilters.searchQuery]);

  // Refresh appointments
  const refreshAppointments = useCallback(async (silent = true) => {
    // If silent, we skip the main loading state but still update the data
    await loadAppointments(1, true, silent);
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

  // Initial load on mount
  useLayoutEffect(() => {
    let mounted = true;
    InteractionManager.runAfterInteractions(() => {
      if (mounted) {
        loadAppointments(1, true, true).catch(() => {});
      }
    });
    return () => { mounted = false; };
  }, [loadAppointments]);

  // Load appointments when filters change
  useEffect(() => {
    const isStatusOnlyChange = 
      prevFiltersRef.current.status !== filters.status &&
      prevFiltersRef.current.dateFrom === filters.dateFrom &&
      prevFiltersRef.current.dateTo === filters.dateTo &&
      prevFiltersRef.current.searchQuery === filters.searchQuery;
    
    // Check if anything actually changed to prevent double-firing on mount
    const hasChanged = 
      prevFiltersRef.current.status !== filters.status ||
      prevFiltersRef.current.dateFrom !== filters.dateFrom ||
      prevFiltersRef.current.dateTo !== filters.dateTo ||
      prevFiltersRef.current.searchQuery !== filters.searchQuery;

    if (!hasChanged) return;

    const dateKey = `${filters.dateFrom}_${filters.dateTo}`;
    const cacheKey = `${dateKey}_${filters.status || 'ALL'}`;
    const masterCacheKey = `${dateKey}_ALL`;

    const cachedData = cacheRef.current[cacheKey];
    const masterCache = cacheRef.current[masterCacheKey];

    if (isStatusOnlyChange) {
      if (masterCache && masterCache.length > 0) {
        // INSTANT CLIENT-SIDE FILTERING: We have the master list for this month!
        // Feed it directly to state, and the useMemo will instantly filter it.
        setAppointments(masterCache);
      } else if (cachedData) {
        // We have the specific subset cached locally for this month
        setAppointments(cachedData);
      } else {
        // Nothing for this month in cache, load it without blocking the UI if we have stale data
        const silent = appointments.length > 0;
        loadAppointments(1, true, silent);
      }
    } else {
      // Use silent load if we already have data to prevent flickering during filter updates
      const isDateChange = prevFiltersRef.current.dateFrom !== filters.dateFrom || 
                          prevFiltersRef.current.dateTo !== filters.dateTo;
      const silent = appointments.length > 0 && !isDateChange;
      loadAppointments(1, true, silent);
    }

    prevFiltersRef.current = filters;
  }, [filters, statsScope, loadAppointments, appointments.length]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshAppointments();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshAppointments]);

  // Memoized appointments with optimistic merge
  const allAppointments = useMemo(() => {
    const contextMap = new Map(contextAppointments.map(apt => [apt.id, apt]));
    const serverIds = new Set(appointments.map(apt => String(apt.id)));
    
    const optimisticOnly = contextAppointments
      .filter(apt => !serverIds.has(String(apt.id)))
      .map(apt => apt as unknown as StaffAppointment);

    const merged = appointments.map(apt => {
      const contextApt = contextMap.get(apt.id);
      if (contextApt) {
        // CRITICAL: Only merge non-destructively.
        // Context entries from socket events are often "slim" (just { id, status }).
        // A blind spread like { ...apt, ...contextApt } would set patient/doctor to undefined
        // because the slim context entry doesn't have them. This was root cause #2.
        const result = { ...apt };
        
        // Only overwrite status if context has one
        if (contextApt.status) result.status = contextApt.status as any;
        if (contextApt.notes !== undefined) result.notes = contextApt.notes;
        if (contextApt.reasonForVisit !== undefined) result.reasonForVisit = contextApt.reasonForVisit;
        
        // Only overwrite patient if context actually has meaningful patient data
        if (contextApt.patient && (contextApt.patient.firstName || contextApt.patient.lastName || contextApt.patient.email)) {
          result.patient = { ...(apt.patient || {}), ...contextApt.patient } as any;
        }
        // Only overwrite doctor if context actually has meaningful doctor data  
        if (contextApt.doctor && ((contextApt.doctor as any).firstName || (contextApt.doctor as any).lastName)) {
          result.doctor = { ...(apt.doctor || {}), ...contextApt.doctor } as any;
        }
        
        return result as StaffAppointment;
      }
      return apt;
    });

    let filtered = [...optimisticOnly, ...merged];
    
    // Apply client-side filter for status if REJECTED,CANCELLED is selected
    if (filters.status === 'REJECTED,CANCELLED') {
      filtered = filtered.filter(a => {
        const s = String(a.status).toUpperCase();
        return s === 'REJECTED' || s === 'CANCELLED';
      });
    } else if (filters.status) {
      const targetStatus = String(filters.status).toUpperCase();
      filtered = filtered.filter(a => String(a.status).toUpperCase() === targetStatus);
    }

    return filtered;
  }, [appointments, contextAppointments, filters.status]);

  // Adjust stats based on optimistic updates
  const adjustedStats = useMemo(() => {
    const baseStats = { ...stats };
    const serverMap = new Map(appointments.map(a => [String(a.id), a]));
    
    // Helper to check if a new appointment falls within the current master scope
    const isWithinScope = (aptDate: string) => {
      if (!statsScope?.dateFrom || !statsScope?.dateTo) return true; // All Months/Overall
      return aptDate >= statsScope.dateFrom && aptDate <= statsScope.dateTo;
    };

    contextAppointments.forEach(contextApt => {
      const serverApt = serverMap.get(String(contextApt.id));
      
      if (serverApt) {
        // Status update for an appointment already in the server list
        if (contextApt.status && contextApt.status !== serverApt.status) {
          const oldKey = serverApt.status.toLowerCase() as keyof AppointmentStats;
          const newKey = contextApt.status.toLowerCase() as keyof AppointmentStats;
          if (typeof baseStats[oldKey] === 'number') baseStats[oldKey] = Math.max(0, (baseStats[oldKey] as number) - 1);
          if (typeof baseStats[newKey] === 'number') baseStats[newKey] = (baseStats[newKey] as number) + 1;
        }
      } else if (contextApt.appointmentDate && isWithinScope(contextApt.appointmentDate)) {
        // NEW Appointment (optimistic/socket) - not in the server list yet
        baseStats.total = (baseStats.total || 0) + 1;
        
        // Status counts
        const statusKey = (contextApt.status || 'PENDING').toLowerCase() as keyof AppointmentStats;
        if (typeof baseStats[statusKey] === 'number') {
          baseStats[statusKey] = (baseStats[statusKey] as number) + 1;
        } else if (statusKey === 'scheduled') {
          // Map scheduled to approved/total if needed
          baseStats.approved = (baseStats.approved || 0) + 1;
        }
        
        // Today count
        const nowStr = new Date().toISOString().split('T')[0];
        if (contextApt.appointmentDate === nowStr) {
          baseStats.todayCount = (baseStats.todayCount || 0) + 1;
        }

        // This Week count
        const today = new Date();
        const diff = today.getDate() - today.getDay();
        const startOfWeek = new Date(today.setDate(diff)).toISOString().split('T')[0];
        const endOfWeek = new Date(today.setDate(diff + 6)).toISOString().split('T')[0];
        if (contextApt.appointmentDate >= startOfWeek && contextApt.appointmentDate <= endOfWeek) {
          baseStats.thisWeekCount = (baseStats.thisWeekCount || 0) + 1;
        }
      }
    });
    
    return baseStats;
  }, [stats, contextAppointments, appointments, statsScope]);

  return {
    appointments: allAppointments,
    stats: adjustedStats,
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

  // Subscribe to appointment socket events so pending list (and thus badge count)
  // stays in sync in realtime when new bookings arrive or staff approve/reject.
  useAppointmentSocket(loadPendingAppointments);

  return {
    appointments,
    loading,
    error,
    refresh: loadPendingAppointments,
  };
};
