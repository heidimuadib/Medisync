import { useQuery, UseQueryResult, useInfiniteQuery, UseInfiniteQueryResult, useQueryClient } from '@tanstack/react-query';
import { useState, useLayoutEffect, useMemo, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PatientAppointment, PatientAppointmentFilters, AppointmentStats, AppointmentListResponse, AppointmentStatus } from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';
import { useAppointmentContext } from '../context/AppointmentContext';

const INITIAL_LIMIT = 5; // Use a reasonable limit to prevent cache truncation bugs during invalidation sweeps
const PAGE_SIZE = 10;

const CACHE_KEY_PREFIX = 'patient_appointments_';
const CACHE_EXPIRY_MS = 1000 * 60 * 5; // 5 minutes cache

interface CachedData {
  appointments: PatientAppointment[];
  stats: AppointmentStats;
  filters: PatientAppointmentFilters;
  timestamp: number;
  hasMore: boolean;
  currentPage: number;
}

// Module-level stats cache to prevent flickering across tabs
let lastKnownStats: AppointmentStats = {
  total: 0, scheduled: 0, completed: 0, cancelled: 0, noShow: 0,
  inProgress: 0, pending: 0, approved: 0, rejected: 0,
  expired: 0, rescheduled: 0,
  todayCount: 0, thisWeekCount: 0,
};

// Module-level memory cache for instant synchronous access (per tab)
const memoryCache = new Map<string, CachedData>();

// Get cache key from filters (unique per tab)
function getCacheKey(filters: PatientAppointmentFilters): string {
  const status = filters.status || 'all';
  const dateFrom = filters.dateFrom || '';
  const dateTo = filters.dateTo || '';
  const showPast = filters.showPast ? 'past' : '';
  return `${CACHE_KEY_PREFIX}${status}_${dateFrom}_${dateTo}_${showPast}`;
}

// Synchronous cache getter
function getCachedDataSync(cacheKey: string): CachedData | undefined {
  const cached = memoryCache.get(cacheKey);
  if (cached) {
    const isExpired = Date.now() - cached.timestamp > CACHE_EXPIRY_MS;
    if (!isExpired) {
      return cached;
    }
    memoryCache.delete(cacheKey);
  }
  return undefined;
}

// Async cache getter (checks AsyncStorage)
async function getCachedData(cacheKey: string): Promise<CachedData | undefined> {
  try {
    // Check memory cache first
    const memoryCached = getCachedDataSync(cacheKey);
    if (memoryCached) return memoryCached;

    // Fallback to AsyncStorage
    const cached = await AsyncStorage.getItem(cacheKey);
    if (!cached) return undefined;

    const data: CachedData = JSON.parse(cached);
    const isExpired = Date.now() - data.timestamp > CACHE_EXPIRY_MS;

    if (isExpired) {
      await AsyncStorage.removeItem(cacheKey);
      return undefined;
    }

    // Store in memory cache
    memoryCache.set(cacheKey, data);

    // Update global stats if available
    if (data.stats && data.stats.total > 0) {
      lastKnownStats = data.stats;
    }

    return data;
  } catch {
    return undefined;
  }
}

// Save to cache
async function saveToCache(cacheKey: string, data: Partial<CachedData>, existing?: CachedData): Promise<void> {
  try {
    const timestamp = Date.now();
    const stats = data.stats || existing?.stats || lastKnownStats;

    // Update global stats
    if (stats.total > 0) {
      lastKnownStats = stats;
    }

    const cacheData: CachedData = {
      appointments: data.appointments || existing?.appointments || [],
      stats,
      filters: data.filters || existing?.filters || {},
      timestamp,
      hasMore: data.hasMore ?? existing?.hasMore ?? false,
      currentPage: data.currentPage ?? existing?.currentPage ?? 1,
    };

    console.log('[useAppointmentsQuery] Saving to cache:', cacheKey, 'Count:', cacheData.appointments.length);

    // Store in memory cache immediately
    memoryCache.set(cacheKey, cacheData);

    // Also save to AsyncStorage
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (err) {
    console.error('[useAppointmentsQuery] Error saving to cache:', err);
  }
}

// Merge new appointments with existing (for pagination)
function mergeAppointments(existing: PatientAppointment[], newOnes: PatientAppointment[]): PatientAppointment[] {
  const existingIds = new Set(existing.map(a => a.id));
  const uniqueNew = newOnes.filter(a => !existingIds.has(a.id));
  return [...existing, ...uniqueNew];
}

export interface UseAppointmentsQueryReturn {
  appointments: PatientAppointment[];
  stats: AppointmentStats;
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  refreshAppointments: (silent?: boolean) => void;
  loadMoreAppointments: () => void;
  isRefreshing: boolean;
}

export function useAppointmentsQuery(
  filters: PatientAppointmentFilters
): UseAppointmentsQueryReturn {
  // Get query client for invalidation
  const queryClient = useQueryClient();

  // Get context for optimistic updates and socket refresh callbacks
  const { appointments: contextAppointments, setRefreshCallback, clearStaleAppointments } = useAppointmentContext();

  const cacheKey = useMemo(() => {
    const key = getCacheKey(filters);
    console.log('[useAppointmentsQuery] Generated cache key:', key, 'for filters:', filters);
    return key;
  }, [
    filters.status,
    filters.dateFrom,
    filters.dateTo,
    filters.showPast,
  ]);

  // Try synchronous cache first (instant, no flicker) - CRITICAL for instant tab switching
  const syncCachedData = useMemo(() => {
    const cached = getCachedDataSync(cacheKey);
    console.log('[useAppointmentsQuery] Sync cache check:', cacheKey, 'Found:', !!cached);
    return cached;
  }, [cacheKey]);

  // Use sync cached data directly if available (instant display)
  // Only use state for AsyncStorage-loaded data
  const [asyncCachedData, setAsyncCachedData] = useState<{ key: string, data: CachedData } | undefined>(undefined);
  const [cacheLoaded, setCacheLoaded] = useState(!!syncCachedData);

  // Prefer sync cache (memory) > async cache (AsyncStorage) (ONLY if key matches) > undefined
  const cachedData = syncCachedData || (asyncCachedData?.key === cacheKey ? asyncCachedData.data : undefined);

  useLayoutEffect(() => {
    // If we have sync cached data, we're done - no need to load from AsyncStorage
    if (syncCachedData) {
      setCacheLoaded(true);
      // Don't clear async cache immediately to avoid thrashing, just don't use it
      return;
    }

    let mounted = true;
    setCacheLoaded(true); // Enable query immediately (will fetch if no cache)

    // Load from AsyncStorage (background, non-blocking)
    console.log('[useAppointmentsQuery] Loading async cache for:', cacheKey);
    getCachedData(cacheKey)
      .then((data) => {
        if (mounted && data) {
          console.log('[useAppointmentsQuery] Async cache found for:', cacheKey);
          setAsyncCachedData({ key: cacheKey, data });
          // Also update memory cache for next time
          memoryCache.set(cacheKey, data);
        } else {
          console.log('[useAppointmentsQuery] No async cache for:', cacheKey);
        }
      })
      .catch(() => {
        // Ignore errors - query will fetch if needed
      });

    return () => {
      mounted = false;
    };
  }, [cacheKey, syncCachedData]);

  // CRITICAL: Only fetch if we DON'T have cached data for this tab
  // This prevents unnecessary API calls when switching tabs
  const shouldFetch = !cachedData || (cachedData && cachedData.appointments.length === 0);

  // Use infinite query for pagination
  const query = useInfiniteQuery({
    queryKey: ['patientAppointments', cacheKey],
    queryFn: async ({ pageParam = 1 }) => {
      console.log('[useAppointmentsQuery] Fetching data for:', cacheKey, 'Page:', pageParam);
      const limit = pageParam === 1 ? INITIAL_LIMIT : PAGE_SIZE;

      // Parallel fetch appointments and FILTERED stats for page 1
      // Use .catch to prevent the whole screen from failing if stats endpoint is missing or slow
      const [response, filteredStats] = await Promise.all([
        appointmentService.getPatientAppointments(filters, pageParam, limit),
        pageParam === 1
          ? appointmentService.getPatientAppointmentStats({ dateFrom: filters.dateFrom, dateTo: filters.dateTo })
            .catch(err => {
              console.warn('[useAppointmentsQuery] Could not fetch filtered stats:', err.message);
              return null;
            })
          : Promise.resolve(null)
      ]);

      // Merge filtered stats if we have them
      if (filteredStats) {
        // SAFETY NET: If the broad stats fetch returned 0 but our newly fetched 
        // list page has cards, use the higher counts to prevent "Flashing 0" bugs.
        const pagePending = response.appointments.filter(a => a.status === 'PENDING').length;
        const pageApproved = response.appointments.filter(a => a.status === 'APPROVED').length;
        const pageCompleted = response.appointments.filter(a => a.status === 'COMPLETED').length;
        const pageCancelled = response.appointments.filter(a => a.status === 'CANCELLED' || a.status === 'REJECTED' || a.status === 'NO_SHOW').length;

        response.stats = {
          ...filteredStats,
          total: Math.max(filteredStats.total || 0, response.appointments.length),
          pending: Math.max(filteredStats.pending || 0, pagePending),
          approved: Math.max(filteredStats.approved || 0, pageApproved),
          completed: Math.max(filteredStats.completed || 0, pageCompleted),
          cancelled: Math.max(filteredStats.cancelled || 0, pageCancelled),
        };
      }

      // Save to cache
      const existing = cachedData || (await getCachedData(cacheKey));
      const mergedAppointments = pageParam === 1
        ? response.appointments
        : mergeAppointments(existing?.appointments || [], response.appointments);

      await saveToCache(
        cacheKey,
        {
          appointments: mergedAppointments,
          stats: response.stats,
          filters,
          hasMore: response.pagination ? pageParam < response.pagination.totalPages : false,
          currentPage: pageParam,
        },
        existing
      );

      // Clear ONLY stale optimistic updates when fresh data loads
      if (pageParam === 1) {
        // Use setTimeout to avoid calling during render
        // 5 seconds allow for race conditions to settle
        setTimeout(() => clearStaleAppointments(5000), 500);
      }

      return {
        appointments: response.appointments,
        stats: filteredStats || response.stats, // Ensure we return the filtered stats if present
        pagination: response.pagination,
        page: pageParam,
      };
    },
    enabled: cacheLoaded && shouldFetch, // Only fetch if no cached data exists
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.pagination) return undefined;
      const totalLoaded = allPages.reduce((sum, page) => sum + page.appointments.length, 0);
      if (totalLoaded < lastPage.pagination.total && lastPage.page < lastPage.pagination.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes - don't refetch if data is fresh
    gcTime: 1000 * 60 * 60, // 1 hour - keep cache longer
    // refetchOnMount: false, // REMOVED: Allow refetch on mount if stale (important for socket updates!)
    refetchOnReconnect: false, // Don't auto-refetch on reconnect if cache exists
    refetchOnWindowFocus: false, // Don't refetch on focus
    refetchInterval: false, // Disable polling - manual refresh only
    ...(cachedData ? {
      initialData: {
        pages: [{
          appointments: cachedData.appointments.slice(0, INITIAL_LIMIT),
          stats: cachedData.stats,
          pagination: {
            page: cachedData.currentPage,
            limit: INITIAL_LIMIT,
            total: cachedData.appointments.length,
            totalPages: Math.ceil(cachedData.appointments.length / INITIAL_LIMIT),
          },
          page: 1,
        }],
        pageParams: [1],
      },
    } : {}),
    placeholderData: cachedData ? {
      pages: [{
        appointments: cachedData.appointments.slice(0, INITIAL_LIMIT),
        stats: cachedData.stats,
        pagination: {
          page: 1,
          limit: INITIAL_LIMIT,
          total: cachedData.appointments.length,
          totalPages: Math.ceil(cachedData.appointments.length / INITIAL_LIMIT),
        },
        page: 1,
      }],
      pageParams: [1],
    } : undefined,
  });

  // Expose serverAppointments for stats calculation
  const serverAppointments = useMemo(() => {
    if (cachedData && cachedData.appointments.length > 0) {
      return cachedData.appointments;
    } else if (query.data?.pages && query.data.pages.length > 0) {
      return query.data.pages.flatMap(page => page.appointments);
    }
    return [];
  }, [query.data, cachedData]);

  // Flatten all pages into single appointments array
  // PRIORITIZE cached data for instant display when switching tabs
  const allAppointments = useMemo(() => {
    // Merge logic:
    // 1. Start with server appointments
    const contextMap = new Map(contextAppointments.map(apt => [apt.id, apt]));
    const serverIds = new Set(serverAppointments.map(apt => apt.id));

    // Helper to check if an appointment matches the current filters
    const matchesFilters = (apt: PatientAppointment) => {
      // 1. Status Filter
      if (filters.status) {
        const statusFilter = filters.status;
        const allowedStatuses = Array.isArray(statusFilter)
          ? statusFilter
          : (typeof statusFilter === 'string' ? statusFilter.split(',').map(s => s.trim()) : [statusFilter]);

        if (!allowedStatuses.includes(apt.status)) {
          return false;
        }
      }

      // 2. Date Filter
      if (filters.dateFrom && apt.appointmentDate < filters.dateFrom) return false;
      if (filters.dateTo && apt.appointmentDate > filters.dateTo) return false;

      // 3. Show Upcoming/Past
      const today = new Date().toISOString().split('T')[0];
      if (filters.showUpcoming && apt.appointmentDate < today) return false;

      return true;
    };

    const optimisticOnly = contextAppointments.filter(apt =>
      !serverIds.has(apt.id) && matchesFilters(apt)
    );

    const updatedServerAppointments = serverAppointments.map(apt => {
      const contextApt = contextMap.get(apt.id);
      if (contextApt) {
        // CRITICAL: Non-destructive merge only.
        // Context entries from socket events are often "slim" (just { id, status }).
        // A blind spread { ...apt, ...contextApt } would set patient/doctor to undefined,
        // wiping out the server's complete data. Only merge specific fields.
        const result = { ...apt };

        // Only overwrite status if context has one
        if (contextApt.status) result.status = contextApt.status;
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

        return result;
      }
      return apt;
    });

    // 5. Final filter to ensure current tab only shows matching items
    // (Crucial if an optimistic update changed a status that no longer fits this tab)
    return [...optimisticOnly, ...updatedServerAppointments].filter(matchesFilters);
  }, [serverAppointments, contextAppointments, filters]);

  // Ref to hold the last valid stable stats to prevent flicker during filter transitions
  const lastStableStatsRef = useRef<AppointmentStats | null>(null);

  // Get stats from latest page or cache
  const stats = useMemo(() => {
    // Determine source of truth for raw counts
    let baseStats: AppointmentStats;
    if (query.data?.pages && query.data.pages.length > 0) {
      baseStats = { ...query.data.pages[0].stats };
    } else if (cachedData?.stats) {
      baseStats = { ...cachedData.stats };
    } else {
      // No data yet - return last known stable stats if they exist (prevents flicker to 0)
      if (lastStableStatsRef.current) {
        return lastStableStatsRef.current;
      }
      baseStats = {
        total: 0, scheduled: 0, completed: 0, cancelled: 0, noShow: 0,
        inProgress: 0, pending: 0, approved: 0, rejected: 0, todayCount: 0,
        thisWeekCount: 0, expired: 0, rescheduled: 0,
      } as AppointmentStats;
    }

    // ADJUST counts based on optimistic context updates (Crucial for instant feedback)
    // If we have local status changes, reflect them in the stats immediately
    const serverMap = new Map(serverAppointments.map(a => [a.id, a]));

    // Helper to check if an appointment falls within the current date scope
    const isWithinScope = (aptDate: string) => {
      if (!filters.dateFrom || !filters.dateTo) return true;
      return aptDate >= filters.dateFrom && aptDate <= filters.dateTo;
    };

    // Only process RECENT context appointments (max 30 seconds old) to prevent
    // stale socket events from corrupting stats counts
    const now = Date.now();
    const MAX_CONTEXT_AGE_MS = 30000; // 30 seconds

    contextAppointments.forEach(contextApt => {
      // Skip stale context entries - they'll be cleared on next refresh
      if (contextApt._timestamp && (now - contextApt._timestamp) > MAX_CONTEXT_AGE_MS) {
        return;
      }

      const serverApt = serverMap.get(contextApt.id);

      // If we have an override on an existing server appointment, adjust counts
      if (serverApt && contextApt.status !== serverApt.status) {
        // Decrease count for server's old status
        const oldStatusKey = serverApt.status.toLowerCase() as keyof AppointmentStats;
        if (typeof baseStats[oldStatusKey] === 'number') {
          (baseStats[oldStatusKey] as number) = Math.max(0, (baseStats[oldStatusKey] as number) - 1);
        }

        // Increase count for new optimistic status
        const newStatusKey = contextApt.status.toLowerCase() as keyof AppointmentStats;
        if (typeof baseStats[newStatusKey] === 'number') {
          (baseStats[newStatusKey] as number) = (baseStats[newStatusKey] as number) + 1;
        }
      }

      // If this is a NEW optimistic booking (not on server yet), add it to stats dynamically
      if (!serverApt && contextApt._isOptimistic && contextApt.status) {
        // Only increase stats if the new appointment actually belongs in the currently viewed month
        if (!contextApt.appointmentDate || isWithinScope(contextApt.appointmentDate)) {
          const newStatusKey = contextApt.status.toLowerCase() as keyof AppointmentStats;
          if (typeof baseStats[newStatusKey] === 'number') {
            (baseStats[newStatusKey] as number) = (baseStats[newStatusKey] as number) + 1;
            baseStats.total += 1;
          }
        }
      }
    });

    // Only update the stable ref if we have meaningful data (total > 0 or we got real server data)
    const hasRealData = (query.data?.pages && query.data.pages.length > 0) || (cachedData?.stats);
    if (hasRealData && baseStats.total >= 0) {
      lastStableStatsRef.current = baseStats;
    }

    return baseStats;
  }, [query.data, cachedData, contextAppointments, serverAppointments, filters]);

  // Loading state - NEVER show loading if we have cached data (instant display)
  const isLoading = useMemo(() => {

    // Only show loading if no cache AND query is actually loading
    return query.isLoading && !cachedData;
  }, [allAppointments.length, cachedData, query.isLoading]);

  // Has more pages
  const hasMore = useMemo(() => {
    if (query.hasNextPage !== undefined) return query.hasNextPage;
    return cachedData?.hasMore ?? false;
  }, [query.hasNextPage, cachedData]);

  // Refresh function - register with context for socket events
  const refreshAppointments = useCallback(async (silent = true) => {
    console.log(`[useAppointmentsQuery] Refreshing appointments (${silent ? 'silent' : 'full'})`);

    if (!silent) {
      // Full refresh: Clear memory cache to ensure we get fresh data
      memoryCache.delete(cacheKey);

      // Clear async cache for this specific tab
      try {
        await AsyncStorage.removeItem(cacheKey);
      } catch (err) {
        console.error('[useAppointmentsQuery] Error clearing async cache:', err);
      }
    }

    // Always invalidate React Query - this triggers a background refetch
    // for ALL tabs so they are fresh when visited
    await queryClient.invalidateQueries({
      queryKey: ['patientAppointments'],
      exact: false
    });

    // Clear old optimistic updates when fresh data starts loading
    clearStaleAppointments(10000);
  }, [cacheKey, queryClient, clearStaleAppointments]);

  // Register refresh callback with context for socket events (like old hook)
  useEffect(() => {
    setRefreshCallback(refreshAppointments);
  }, [setRefreshCallback, refreshAppointments]);

  // Load more function
  const loadMoreAppointments = () => {
    if (hasMore && !query.isFetchingNextPage) {
      query.fetchNextPage();
    }
  };

  return {
    appointments: allAppointments,
    stats,
    loading: isLoading,
    error: query.error,
    hasMore,
    refreshAppointments: refreshAppointments as (silent?: boolean) => Promise<void>,
    loadMoreAppointments,
    isRefreshing: query.isRefetching && !cachedData,
  };
}

