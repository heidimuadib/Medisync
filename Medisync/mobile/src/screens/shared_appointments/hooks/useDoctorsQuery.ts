import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { useState, useLayoutEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Doctor } from '../types/appointment.types';
import { appointmentService } from '../services';

export interface DoctorsData {
  doctors: Doctor[];
}

const CACHE_KEY = 'available_doctors';
const CACHE_EXPIRY_MS = 1000 * 60 * 10; // 10 minutes

interface CachedData {
  data: DoctorsData;
  timestamp: number;
}

// Module-level memory cache for instant synchronous access
const memoryCache: { data: DoctorsData | null; timestamp: number } = {
  data: null,
  timestamp: 0,
};

async function fetchDoctors(): Promise<DoctorsData> {
  const data = await appointmentService.getAvailableDoctors();
  const source: any[] = Array.isArray(data)
    ? data
    : (data && typeof data === 'object' && 'doctors' in data && Array.isArray((data as any).doctors))
    ? (data as any).doctors
    : [];
  
  const doctors: Doctor[] = source.map((d: any) => {
    let firstName = d.firstName ?? d.firstname ?? d.name?.first ?? '';
    let lastName = d.lastName ?? d.lastname ?? d.name?.last ?? '';
    
    if (!firstName && !lastName) {
      const fullName = d.name ?? d.fullName ?? d.displayName ?? d.doctorName ?? '';
      if (fullName) {
        const nameParts = fullName.trim().split(' ');
        firstName = nameParts[0] || '';
        lastName = nameParts.slice(1).join(' ') || '';
      }
    }
    
    return {
      id: d.id ?? d.userId ?? d._id ?? String(Math.random()),
      userId: d.userId ?? d.userid ?? d.id ?? d._id ?? '',
      firstName,
      lastName,
      email: d.email ?? '',
      phoneNumber: d.phoneNumber ?? d.phonenumber,
      specialization: d.specialization ?? d.specialty,
      profilePictureUrl: d.profilePictureUrl ?? d.profilepictureurl ?? d.avatarUrl ?? d.profileImageUrl,
      bio: d.bio,
      experience: d.experience ?? d.experience_years,
      rating: d.rating,
      consultationFee: d.consultationFee ?? d.consultationfee,
      clinic: d.clinic,
      address: d.address,
    };
  });
  
  return { doctors };
}

async function getCachedData(): Promise<DoctorsData | undefined> {
  try {
    // Check memory cache first (synchronous, instant)
    if (memoryCache.data && Date.now() - memoryCache.timestamp < CACHE_EXPIRY_MS) {
      return memoryCache.data;
    }
    
    // Fallback to AsyncStorage
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (!cached) return undefined;
    
    const { data, timestamp }: CachedData = JSON.parse(cached);
    const isExpired = Date.now() - timestamp > CACHE_EXPIRY_MS;
    
    if (isExpired) {
      await AsyncStorage.removeItem(CACHE_KEY);
      return undefined;
    }
    
    // Store in memory cache for next time
    memoryCache.data = data;
    memoryCache.timestamp = timestamp;
    
    return data;
  } catch {
    return undefined;
  }
}

export async function saveToCache(data: DoctorsData): Promise<void> {
  try {
    const timestamp = Date.now();
    
    // Store in memory cache immediately (synchronous)
    memoryCache.data = data;
    memoryCache.timestamp = timestamp;
    
    // Also save to AsyncStorage (async)
    const cacheData: CachedData = { data, timestamp };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
  } catch {
    // Ignore cache save errors
  }
}

// Synchronous cache getter for immediate access
export function getCachedDataSync(): DoctorsData | undefined {
  if (memoryCache.data && Date.now() - memoryCache.timestamp < CACHE_EXPIRY_MS) {
    return memoryCache.data;
  }
  return undefined;
}

// Export prefetch function for eager loading
export async function prefetchDoctors(): Promise<void> {
  try {
    // Check if already in memory cache
    const cached = getCachedDataSync();
    if (cached) return; // Already cached
    
    // Pre-fetch and cache immediately
    const data = await fetchDoctors();
    await saveToCache(data);
  } catch {
    // Ignore prefetch errors - will fetch normally when needed
  }
}

export function useDoctorsQuery(): UseQueryResult<DoctorsData, Error> {
  // Try synchronous memory cache first (instant, no flicker)
  const syncCachedData = useMemo(() => getCachedDataSync(), []);
  
  const [cachedData, setCachedData] = useState<DoctorsData | undefined>(syncCachedData);
  const [cacheLoaded, setCacheLoaded] = useState(!!syncCachedData);
  
  useLayoutEffect(() => {
    // If we already have sync cached data, skip async load
    if (syncCachedData) {
      setCacheLoaded(true);
      return;
    }
    
    let mounted = true;
    
    // Load from AsyncStorage and update memory cache
    getCachedData()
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
  }, [syncCachedData]);

  const queryEnabled = cacheLoaded || !!cachedData;

  const query = useQuery({
    queryKey: ['availableDoctors'],
    queryFn: async () => {
      const data = await fetchDoctors();
      await saveToCache(data);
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
  } as UseQueryResult<DoctorsData, Error>;
}

