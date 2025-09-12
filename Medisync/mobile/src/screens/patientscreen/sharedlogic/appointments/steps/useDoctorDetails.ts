import { useCallback, useEffect, useState } from 'react';
import { Doctor } from '../../appointments/types';
import { fetchDoctors } from '../../../../../services/patientService';

async function getAuthHeaders() {
  const token = await secureStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
}

export interface DoctorDetailsState {
  doctor: Doctor | null;
  loading: boolean;
  error?: string;
}

export const useDoctorDetails = (doctorId?: string, initialDoctor?: Doctor | null) => {
  const [state, setState] = useState<DoctorDetailsState>({ doctor: initialDoctor || null, loading: !!(doctorId && !initialDoctor) });

  const load = useCallback(async (id?: string) => {
    const fetchId = id || doctorId;
    if (!fetchId) return;
    try {
      // If we already have initialDoctor, no need to fetch
      if (initialDoctor) {
        setState({ doctor: initialDoctor, loading: false });
        return;
      }
      setState(prev => ({ ...prev, loading: true, error: undefined }));
      const data: any = await fetchDoctors();
      const list: any[] = Array.isArray(data) ? data : Array.isArray(data?.doctors) ? data.doctors : [];
      const d = list.find((x: any) => (x.id ?? x.userId ?? x._id) === fetchId);
      if (!d) {
        setState({ doctor: null, loading: false, error: 'Doctor not found' });
        return;
      }
      const mapped: Doctor = {
        id: d.id ?? d.userId ?? d._id ?? fetchId,
        userId: d.userId ?? d.id ?? d._id ?? fetchId,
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
      };
      setState({ doctor: mapped, loading: false });
    } catch (err: any) {
      setState({ doctor: null, loading: false, error: err?.message || 'Failed to load doctor' });
    }
  }, [doctorId, initialDoctor]);

  useEffect(() => {
    if (initialDoctor) {
      setState({ doctor: initialDoctor, loading: false });
      return;
    }
    if (doctorId) load(doctorId);
  }, [doctorId, initialDoctor, load]);

  return { ...state, reload: load };
};


