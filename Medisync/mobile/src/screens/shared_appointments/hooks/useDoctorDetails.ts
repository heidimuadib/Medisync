import { useCallback, useEffect, useState } from 'react';
import { appointmentService } from '../services/appointment.service';
import { Doctor } from '../types/appointment.types';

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

      // Use the centralized appointment service to get available doctors
      const doctors = await appointmentService.getAvailableDoctors();
      const d: any = doctors.find((x: any) => (x.id ?? x.userId) === fetchId);

      if (!d) {
        setState({ doctor: null, loading: false, error: 'Doctor not found' });
        return;
      }

      const mapped: Doctor = {
        id: d.id ?? d.userId ?? fetchId,
        userId: d.userId ?? d.id ?? fetchId,
        firstName: d.firstName ?? '',
        lastName: d.lastName ?? '',
        email: d.email ?? '',
        phoneNumber: d.phoneNumber,
        specialization: d.specialization,
        profilePictureUrl: d.profilePictureUrl,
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
