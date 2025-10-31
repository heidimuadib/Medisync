import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { appointmentService, getAuthHeaders } from '../services/appointment.service';
import { Doctor } from '../types/appointment.types';
import { getApiUrl } from '../../../utils/networkConfig';

export interface DoctorDetailsState {
  doctor: Doctor | null;
  loading: boolean;
  error?: string;
  scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string; capacity_per_block?: number }>;
  exceptionBlocks?: Array<{ exception_date: string; is_closed: boolean; reason?: string }>;
}

export const useDoctorDetails = (doctorIdRaw?: string, initialDoctor?: Doctor | null) => {
  // During consumption, always ensure to use userId for doctorIdRaw (backend expects user_id)
  // Accepts either users.id or doctors.id for compatibility, but prefers userId
  const normDoctorId =
    (initialDoctor && (initialDoctor.userId || initialDoctor.id)) || doctorIdRaw;
  const [state, setState] = useState<DoctorDetailsState>({ doctor: initialDoctor || null, loading: !!(normDoctorId && !initialDoctor) });

  const load = useCallback(async (idProp?: string) => {
    const fetchId = idProp || normDoctorId;
    if (!fetchId) {
      console.log('[DoctorDetailsHook] No doctorId provided');
      return;
    }
    if (/^[0-9a-f\-]{36}$/.test(fetchId)) {
      // This looks like a UUID. But backend expects user id, so check for common mispass.
      console.warn('[DoctorDetailsHook] fetchId looks like a UUID. Make sure this is users.id, not doctors.id:', fetchId);
    }
    console.log('[DoctorDetailsHook] Attempting fetch: /users/doctors/' + fetchId + '/schedule');
    setState(prev => ({ ...prev, loading: true, error: undefined }));
    let loadedDoctor: Doctor | null = null;
    let scheduleBlocks: any[] = [];
    let exceptionBlocks: any[] = [];
    try {
      const apiUrl = getApiUrl(`/users/doctors/${fetchId}/schedule`);
      const authHeaders = await getAuthHeaders();
      const resp = await axios.get(apiUrl, authHeaders);
      console.log('[DoctorDetailsHook] /schedule endpoint response:', resp.status, resp.data);
      const d = resp.data?.doctor;
      scheduleBlocks = resp.data?.schedule_blocks || [];
      exceptionBlocks = resp.data?.exception_blocks || [];
      if (d && d.id) {
        // Try to enrich with user's profile picture if missing
        let profile_picture_url: string | undefined = d.profile_picture_url;
        try {
          if (!profile_picture_url) {
            const userId = d.user_id || d.id;
            const userApi = getApiUrl(`/users/${userId}`);
            const userResp = await axios.get(userApi, authHeaders);
            const userData = userResp.data || {};
            profile_picture_url = userData.profilePictureUrl || userData.profile_picture_url;
          }
        } catch (enrichErr) {
          // ignore enrich error, fallback to undefined
        }
        loadedDoctor = {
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
        setState({
          doctor: loadedDoctor,
          loading: false,
          error: undefined,
          scheduleBlocks,
          exceptionBlocks,
        });
        console.log('[DoctorDetailsHook] Loaded from schedule endpoint:', loadedDoctor);
        return;
      }
    } catch (err: any) {
      if (err?.response?.status) {
        console.warn('[DoctorDetailsHook] /schedule endpoint error:', err.response.status, err.response.data || err.message);
      } else {
        console.warn('[DoctorDetailsHook] /schedule endpoint network/error:', err?.message);
      }
    }
    // 2. Fallback to getAvailableDoctors
    console.log('[DoctorDetailsHook] Falling back to getAvailableDoctors for id:', fetchId);
    try {
      const doctors = await appointmentService.getAvailableDoctors();
      loadedDoctor = doctors.find((x: any) => (x.userId ?? x.id) === fetchId) || null;
      if (loadedDoctor) {
        console.log('[DoctorDetailsHook] Loaded from getAvailableDoctors:', loadedDoctor);
        setState(prev => ({ ...prev, doctor: loadedDoctor, loading: false }));
        return;
      }
      console.warn('[DoctorDetailsHook] Not found in getAvailableDoctors with id:', fetchId);
      setState(prev => ({ ...prev, doctor: null, loading: false, error: 'Doctor not found' }));
    } catch (err: any) {
      setState(prev => ({ ...prev, doctor: null, loading: false, error: err?.message || 'Failed to load doctor' }));
    }
  }, [normDoctorId, initialDoctor]);

  useEffect(() => {
    if (initialDoctor) {
      setState(s => ({ ...s, doctor: initialDoctor, loading: false }));
    }
    if (normDoctorId) load(normDoctorId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normDoctorId, initialDoctor]);

  return { ...state, reload: load };
};

