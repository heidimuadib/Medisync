import { useCallback, useEffect, useState } from 'react';
import { Doctor } from '../types';
import { appointmentService } from '../services';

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
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(undefined);
      const data = await appointmentService.getAvailableDoctors();
      console.log('Raw doctors data from API:', data);
      const source: any[] = Array.isArray(data)
        ? data
        : (data && typeof data === 'object' && 'doctors' in data && Array.isArray((data as any).doctors))
        ? (data as any).doctors
        : [];
      const list: Doctor[] = source.map((d: any) => ({
        id: d.id ?? d.userId ?? d._id ?? String(Math.random()),
        userId: d.userId ?? d.id ?? d._id ?? '',
        firstName: d.firstName ?? d.name?.first ?? '',
        lastName: d.lastName ?? d.name?.last ?? '',
        email: d.email ?? '',
        phoneNumber: d.phoneNumber,
        specialization: d.specialization ?? d.specialty,
        profilePictureUrl: d.profilePictureUrl ?? d.avatarUrl ?? d.profileImageUrl,
        bio: d.bio,
        experience: d.experience,
        rating: d.rating,
        consultationFee: d.consultationFee,
      }));
      
      console.log('Mapped doctors:', list);
      setDoctors(list);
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
