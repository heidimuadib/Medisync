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
