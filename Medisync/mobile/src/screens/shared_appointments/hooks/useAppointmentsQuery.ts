import { useQuery, UseQueryResult, useInfiniteQuery, UseInfiniteQueryResult } from '@tanstack/react-query';
import { useState, useLayoutEffect, useMemo, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PatientAppointment, PatientAppointmentFilters, AppointmentStats, AppointmentListResponse } from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';
import { useAppointmentContext } from '../context/AppointmentContext';

const INITIAL_LIMIT = 2; // Only fetch 2 items initially (minimal, instant load)
const PAGE_SIZE = 10; // Load 10 more when scrolling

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
    return data;
  } catch {
    return undefined;
  }
}

// Save to cache
async function saveToCache(cacheKey: string, data: Partial<CachedData>, existing?: CachedData): Promise<void> {
  try {
    const timestamp = Date.now();
    const cacheData: CachedData = {
      appointments: data.appointments || existing?.appointments || [],
      stats: data.stats || existing?.stats || {
        total: 0, scheduled: 0, completed: 0, cancelled: 0, noShow: 0,
        inProgress: 0, pending: 0, approved: 0, rejected: 0, todayCount: 0, thisWeekCount: 0,
      },
      filters: data.filters || existing?.filters || {},
      timestamp,
      hasMore: data.hasMore ?? existing?.hasMore ?? false,
      currentPage: data.currentPage ?? existing?.currentPage ?? 1,
    };

    // Store in memory cache immediately
    memoryCache.set(cacheKey, cacheData);

    // Also save to AsyncStorage
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch {
    // Ignore cache errors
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
  refreshAppointments: () => void;
  loadMoreAppointments: () => void;
  isRefreshing: boolean;
}

export function useAppointmentsQuery(
  filters: PatientAppointmentFilters
): UseAppointmentsQueryReturn {
  // Get context for optimistic updates and socket refresh callbacks
  const { appointments: contextAppointments, setRefreshCallback, clearAppointments } = useAppointmentContext();

  const cacheKey = useMemo(() => getCacheKey(filters), [
    filters.status,
    filters.dateFrom,
    filters.dateTo,
    filters.showPast,
  ]);

  // Try synchronous cache first (instant, no flicker) - CRITICAL for instant tab switching
  const syncCachedData = useMemo(() => getCachedDataSync(cacheKey), [cacheKey]);

  // Use sync cached data directly if available (instant display)
  // Only use state for AsyncStorage-loaded data
  const [asyncCachedData, setAsyncCachedData] = useState<CachedData | undefined>(undefined);
  const [cacheLoaded, setCacheLoaded] = useState(!!syncCachedData);
  
  // Prefer sync cache (memory) > async cache (AsyncStorage) > undefined
  const cachedData = syncCachedData || asyncCachedData;

  useLayoutEffect(() => {
    // If we have sync cached data, we're done - no need to load from AsyncStorage
    if (syncCachedData) {
      setCacheLoaded(true);
      setAsyncCachedData(undefined); // Clear async cache since sync is available
      return;
    }

    let mounted = true;
    setCacheLoaded(true); // Enable query immediately (will fetch if no cache)

    // Load from AsyncStorage (background, non-blocking)
    getCachedData(cacheKey)
      .then((data) => {
        if (mounted && data) {
          setAsyncCachedData(data);
          // Also update memory cache for next time
          memoryCache.set(cacheKey, data);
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
      const limit = pageParam === 1 ? INITIAL_LIMIT : PAGE_SIZE;
      const response = await appointmentService.getPatientAppointments(filters, pageParam, limit);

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

      // Clear optimistic updates when fresh data loads (on first page load only)
      if (pageParam === 1) {
        // Use setTimeout to avoid calling during render
        setTimeout(() => clearAppointments(), 0);
      }

      return {
        appointments: response.appointments,
        stats: response.stats,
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
    refetchOnMount: false, // Don't refetch if cached - show cached data instantly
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

  // Flatten all pages into single appointments array
  // PRIORITIZE cached data for instant display when switching tabs
  const allAppointments = useMemo(() => {
    let serverAppointments: PatientAppointment[] = [];
    
    // If we have cached data, use it FIRST (instant display)
    // Only use query.data if cache doesn't exist or is incomplete
    if (cachedData && cachedData.appointments.length > 0) {
      serverAppointments = cachedData.appointments;
    } else if (query.data?.pages && query.data.pages.length > 0) {
      serverAppointments = query.data.pages.flatMap(page => page.appointments);
    }

    // Merge with optimistic updates from context (like old hook)
    const serverIds = new Set(serverAppointments.map(apt => apt.id));
    const optimisticOnly = contextAppointments.filter(apt => !serverIds.has(apt.id));
    
    return [...optimisticOnly, ...serverAppointments];
  }, [query.data, cachedData, contextAppointments]);

  // Get stats from latest page or cache
  const stats = useMemo(() => {
    if (query.data?.pages && query.data.pages.length > 0) {
      return query.data.pages[query.data.pages.length - 1].stats;
    }
    return cachedData?.stats || {
      total: 0, scheduled: 0, completed: 0, cancelled: 0, noShow: 0,
      inProgress: 0, pending: 0, approved: 0, rejected: 0, todayCount: 0, thisWeekCount: 0,
    };
  }, [query.data, cachedData]);

  // Loading state - NEVER show loading if we have cached data (instant display)
  const isLoading = useMemo(() => {
    // If we have any appointments (from cache or query), NEVER show loading
    if (allAppointments.length > 0) return false;
    // If we have cached data, NEVER show loading (even if query is loading in background)
    if (cachedData && cachedData.appointments.length > 0) return false;
    // Only show loading if no cache AND query is actually loading
    return query.isLoading && !cachedData;
  }, [allAppointments.length, cachedData, query.isLoading]);

  // Has more pages
  const hasMore = useMemo(() => {
    if (query.hasNextPage !== undefined) return query.hasNextPage;
    return cachedData?.hasMore ?? false;
  }, [query.hasNextPage, cachedData]);

  // Use ref to store refetch function (stable reference)
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  // Refresh function - register with context for socket events
  const refreshAppointments = useCallback(() => {
    queryRef.current.refetch();
    // Clear cache to force fresh fetch
    memoryCache.delete(cacheKey);
    AsyncStorage.removeItem(cacheKey).catch(() => {});
    // Clear optimistic updates when fresh data loads (like old hook)
    clearAppointments();
  }, [cacheKey, clearAppointments]); // Removed query from deps - using ref instead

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
    refreshAppointments,
    loadMoreAppointments,
    isRefreshing: query.isRefetching && !cachedData,
  };
}

