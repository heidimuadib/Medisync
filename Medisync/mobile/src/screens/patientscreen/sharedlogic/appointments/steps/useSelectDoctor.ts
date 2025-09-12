import { useCallback, useEffect, useState } from 'react';
import { Doctor } from '../../appointments/types';
import { UseSelectDoctorReturn } from './types';
import { fetchDoctors } from '../../../../../services/patientService';

export const useSelectDoctor = (): UseSelectDoctorReturn => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(undefined);
      const data = (await fetchDoctors()) as any;
      const source: any[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.doctors)
        ? data.doctors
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
      setDoctors(list);
    } catch (err: any) {
      console.error('Failed to load doctors', err);
      setError(err?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { doctors, loading, error, refresh: load };
};


