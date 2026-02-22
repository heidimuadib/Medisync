import { useCallback, useEffect, useState, useLayoutEffect } from 'react';
import { Doctor } from '../types';
import { appointmentService } from '../services';
import { getCachedDataSync, saveToCache } from './useDoctorsQuery';
import { useSocket } from '../../../context/SocketContext';

export interface UseSelectDoctorReturn {
  doctors: Doctor[];
  loading: boolean;
  error: string | undefined;
  refresh: () => void;
  searchDoctors: (query: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const useSelectDoctor = (): UseSelectDoctorReturn => {
  const { socket } = useSocket();
  // Try to get cached data immediately (synchronous, no flicker)
  const syncCachedData = getCachedDataSync();
  const [doctors, setDoctors] = useState<Doctor[]>(syncCachedData?.doctors || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Set cached data immediately if available (prevents flicker)
  useLayoutEffect(() => {
    if (syncCachedData?.doctors && syncCachedData.doctors.length > 0 && doctors.length === 0) {
      setDoctors(syncCachedData.doctors);
    }
  }, [syncCachedData, doctors.length]);

  const load = useCallback(async () => {
    try {
      // Check cache first (instant, no loading spinner)
      const cached = getCachedDataSync();
      if (cached?.doctors && cached.doctors.length > 0) {
        setDoctors(cached.doctors);
        // Still fetch in background to refresh cache, but don't show loading
        setLoading(false);
      } else {
      setLoading(true);
      }
      
      setError(undefined);
      const data = await appointmentService.getAvailableDoctors();
      const source: any[] = Array.isArray(data)
        ? data
        : (data && typeof data === 'object' && 'doctors' in data && Array.isArray((data as any).doctors))
        ? (data as any).doctors
        : [];
      const list: Doctor[] = source.map((d: any) => {
        // Handle various name field structures (including lowercase from API)
        let firstName = d.firstName ?? d.firstname ?? d.name?.first ?? '';
        let lastName = d.lastName ?? d.lastname ?? d.name?.last ?? '';
        
        // If firstName/lastName are empty, try to parse from other name fields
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
      
      setDoctors(list);
      // Save to cache for next time
      saveToCache({ doctors: list }).catch(() => {
        // Ignore cache save errors
      });
    } catch (err: any) {
      console.error('Failed to load doctors', err);
      setError(err?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }, []);

  const searchDoctors = useCallback((query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      load();
      return;
    }
    
    const filtered = doctors.filter(doctor => 
      `${doctor.firstName} ${doctor.lastName}`.toLowerCase().includes(query.toLowerCase()) ||
      doctor.specialization?.toLowerCase().includes(query.toLowerCase())
    );
    setDoctors(filtered);
  }, [doctors, load]);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh doctor list when a doctor user is created/activated by superadmin
  useEffect(() => {
    if (!socket) return;

    const handleUserStatusChanged = (data: any) => {
      if (data?.role === 'DOCTOR') {
        load();
      }
    };

    socket.on('user:status_changed', handleUserStatusChanged);
    return () => {
      socket.off('user:status_changed', handleUserStatusChanged);
    };
  }, [socket, load]);

  return { 
    doctors, 
    loading, 
    error, 
    refresh: load,
    searchDoctors,
    searchQuery,
    setSearchQuery,
  };
};
