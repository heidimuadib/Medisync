import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Platform } from 'react-native';
import { getApiUrl } from '../../../../utils/networkConfig';

export type DoctorAppointment = {
  id: string;
  patientName: string;
  appointmentTime: string; // display time
  reason?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'IN_PROGRESS';
};

export type UseDALogicReturn = {
  loading: boolean;
  appointments: DoctorAppointment[];
  activeTab: 'today' | 'queue';
  setActiveTab: (tab: 'today' | 'queue') => void;
  updateStatus: (id: string, status: DoctorAppointment['status']) => Promise<void>;
  refresh: () => Promise<void>;
};

const getWebToken = (): string | null => {
  try {
    if (Platform.OS === 'web') {
      return (
        (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('access_token')) ||
        (typeof localStorage !== 'undefined' && localStorage.getItem('access_token')) ||
        null
      );
    }
  } catch {}
  return null;
};

export function useDALogic(): UseDALogicReturn {
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [activeTab, setActiveTab] = useState<'today' | 'queue'>('today');

  const authHeaders = useMemo(() => {
    const token = getWebToken();
    return token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : undefined;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await axios.get(getApiUrl('/doctor/appointments'), authHeaders);
      const list = Array.isArray(resp.data) ? resp.data : [];
      setAppointments(list as DoctorAppointment[]);
    } catch (e) {
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = useCallback(
    async (id: string, status: DoctorAppointment['status']) => {
      try {
        await axios.patch(getApiUrl(`/doctor/appointments/${id}/status`), { status }, authHeaders);
        setAppointments(prev => prev.map(a => (a.id === id ? { ...a, status } : a)));
      } catch {}
    },
    [authHeaders]
  );

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  return { loading, appointments, activeTab, setActiveTab, updateStatus, refresh };
}

