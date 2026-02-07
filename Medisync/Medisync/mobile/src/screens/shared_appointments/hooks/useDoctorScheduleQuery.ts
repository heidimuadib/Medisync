import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { useState, useLayoutEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';
import { Doctor } from '../types/appointment.types';

const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
};

export interface DoctorScheduleData {
  doctor: Doctor;
  scheduleBlocks: Array<{ weekday: string; start_time: string; end_time: string; capacity_per_block?: number }>;
  exceptionBlocks: Array<{ exception_date: string; is_closed: boolean; reason?: string }>;
}

const CACHE_KEY_PREFIX = 'doctor_schedule_';
const CACHE_EXPIRY_MS = 1000 * 60 * 10; // 10 minutes

interface CachedData {
  data: DoctorScheduleData;
  timestamp: number;
}

// Module-level memory cache for instant synchronous access
const memoryCache = new Map<string, { data: DoctorScheduleData; timestamp: number }>();

async function fetchDoctorSchedule(doctorId: string): Promise<DoctorScheduleData> {
  const apiUrl = getApiUrl(`/users/doctors/${doctorId}/schedule`);
  const authHeaders = await getAuthHeaders();
  const resp = await axios.get(apiUrl, authHeaders);
  
  const d = resp.data?.doctor;
  const scheduleBlocks = resp.data?.schedule_blocks || [];
  const exceptionBlocks = resp.data?.exception_blocks || [];
  
  let profile_picture_url: string | undefined = d.profile_picture_url;
  
  // Enrich with user's profile picture if missing
  try {
    if (!profile_picture_url) {
      const userId = d.user_id || d.id;
      const userApi = getApiUrl(`/users/${userId}`);
      const userResp = await axios.get(userApi, authHeaders);
      const userData = userResp.data || {};
      profile_picture_url = userData.profilePictureUrl || userData.profile_picture_url;
    }
  } catch {
    // Ignore enrich error, fallback to undefined
  }
  
  const loadedDoctor: Doctor = {
    id: d.user_id || d.id,
    userId: d.user_id || d.id,
    firstName: d.first_name || d.firstName || '',
    lastName: d.last_name || d.lastName || '',
    email: d.email || '',
    phoneNumber: d.phone_number,
    specialization: d.specialization,
    profilePictureUrl: profile_picture_url,
    bio: d.bio,
    experience: d.experience_years,
    rating: d.rating,
    consultationFee: d.consultation_fee,
    clinic: d.clinic || d.address || d.clinic_address || '',
    address: d.address || d.clinic_address || '',
  };
  
  return {
    doctor: loadedDoctor,
    scheduleBlocks,
    exceptionBlocks,
  };
}

async function getCachedData(doctorId: string): Promise<DoctorScheduleData | undefined> {
  try {
    const cacheKey = `${CACHE_KEY_PREFIX}${doctorId}`;
    
    // Check memory cache first (synchronous, instant)
    const memoryCached = memoryCache.get(cacheKey);
    if (memoryCached) {
      const isExpired = Date.now() - memoryCached.timestamp > CACHE_EXPIRY_MS;
      if (!isExpired) {
        return memoryCached.data;
      }
      memoryCache.delete(cacheKey);
    }
    
    // Fallback to AsyncStorage
    const cached = await AsyncStorage.getItem(cacheKey);
    if (!cached) return undefined;
    
    const { data, timestamp }: CachedData = JSON.parse(cached);
    const isExpired = Date.now() - timestamp > CACHE_EXPIRY_MS;
    
    if (isExpired) {
      await AsyncStorage.removeItem(cacheKey);
      return undefined;
    }
    
    // Store in memory cache for next time
    memoryCache.set(cacheKey, { data, timestamp });
    
    return data;
  } catch {
    return undefined;
  }
}

async function saveToCache(doctorId: string, data: DoctorScheduleData): Promise<void> {
  try {
    const cacheKey = `${CACHE_KEY_PREFIX}${doctorId}`;
    const timestamp = Date.now();
    const cacheData: CachedData = {
      data,
      timestamp,
    };
    
    // Store in memory cache immediately (synchronous)
    memoryCache.set(cacheKey, { data, timestamp });
    
    // Also save to AsyncStorage (async)
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch {
    // Ignore cache save errors
  }
}

// Synchronous cache getter for immediate access
function getCachedDataSync(doctorId: string): DoctorScheduleData | undefined {
  const cacheKey = `${CACHE_KEY_PREFIX}${doctorId}`;
  const memoryCached = memoryCache.get(cacheKey);
  if (memoryCached) {
    const isExpired = Date.now() - memoryCached.timestamp > CACHE_EXPIRY_MS;
    if (!isExpired) {
      return memoryCached.data;
    }
    memoryCache.delete(cacheKey);
  }
  return undefined;
}

// Export prefetch function for eager loading
export async function prefetchDoctorSchedule(doctorId: string): Promise<void> {
  if (!doctorId) return;
  
  // Check if already in memory cache
  const cached = getCachedDataSync(doctorId);
  if (cached) return; // Already cached
  
  try {
    // Pre-fetch and cache immediately
    const data = await fetchDoctorSchedule(doctorId);
    await saveToCache(doctorId, data);
  } catch {
    // Ignore prefetch errors - will fetch normally when needed
  }
}

export function useDoctorScheduleQuery(
  doctorId?: string
): UseQueryResult<DoctorScheduleData, Error> & {
  scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string }>;
  exceptionBlocks?: Array<{ exception_date: string; is_closed: boolean; reason?: string }>;
} {
  // Try synchronous memory cache first (instant, no flicker)
  const syncCachedData = useMemo(() => {
    return doctorId ? getCachedDataSync(doctorId) : undefined;
  }, [doctorId]);
  
  const [cachedData, setCachedData] = useState<DoctorScheduleData | undefined>(syncCachedData);
  const [cacheLoaded, setCacheLoaded] = useState(!!syncCachedData);
  
  useLayoutEffect(() => {
    if (!doctorId) {
      setCacheLoaded(true);
      return;
    }
    
    // If we already have sync cached data, skip async load
    if (syncCachedData) {
      setCacheLoaded(true);
      return;
    }
    
    let mounted = true;
    
    // Load from AsyncStorage and update memory cache
    getCachedData(doctorId)
      .then((data) => {
        if (mounted) {
          setCachedData(data || undefined);
          setCacheLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setCacheLoaded(true);
        }
      });
    
    return () => {
      mounted = false;
    };
  }, [doctorId, syncCachedData]);

  const queryEnabled = !doctorId || cacheLoaded || !!cachedData;

  const query = useQuery({
    queryKey: ['doctorSchedule', doctorId],
    queryFn: async () => {
      if (!doctorId) {
        throw new Error('Doctor ID is required');
      }
      const data = await fetchDoctorSchedule(doctorId);
      await saveToCache(doctorId, data);
      return data;
    },
    enabled: queryEnabled,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
    refetchOnMount: false,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    ...(cachedData ? { initialData: cachedData } : {}),
    placeholderData: cachedData,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
  
  const displayData = query.data || cachedData;
  const isLoading = displayData ? false : query.isLoading;
  
  return {
    ...query,
    data: displayData,
    isLoading,
    isFetching: query.isFetching && !cachedData,
    scheduleBlocks: displayData?.scheduleBlocks,
    exceptionBlocks: displayData?.exceptionBlocks,
  } as UseQueryResult<DoctorScheduleData, Error> & {
    scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string }>;
    exceptionBlocks?: Array<{ exception_date: string; is_closed: boolean; reason?: string }>;
  };
}

