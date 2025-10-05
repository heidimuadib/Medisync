import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import { useSocket } from '../../../context/SocketContext';

export interface StaffAppointment {
  id: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
  };
  doctor: {
    id: string;
    firstName: string;
    lastName: string;
    specialization: string;
  };
  appointmentDate: string;
  appointmentTime: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW' | 'COMPLETED';
  reasonForVisit?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentStats {
  total: number;
  pending: number;
  approved: number;
  completed: number;
  cancelled: number;
}

const getToken = async (): Promise<string | null> => {
  if (typeof window !== 'undefined' && (window as any).localStorage) {
    try {
      return localStorage.getItem('access_token');
    } catch {
      return null;
    }
  }
  try {
    const SecureStore: any = await import('expo-secure-store');
    const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
    if (typeof getItemAsync === 'function') {
      return await getItemAsync('access_token');
    }
  } catch {
    // ignore
  }
  return null;
};


export function useStaffAppointments() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [stats, setStats] = useState<AppointmentStats>({
    total: 0,
    pending: 0,
    approved: 0,
    completed: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  
  // Cache appointments for 10 seconds to prevent unnecessary refetches
  const CACHE_DURATION = 10000;

  const fetchAppointments = useCallback(async (forceRefresh = false) => {
    const now = Date.now();
    
    // Skip fetch if we have recent data and not forcing refresh
    if (!forceRefresh && appointments.length > 0 && (now - lastFetchTime) < CACHE_DURATION) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      const token = await getToken();
      if (!token) {
        throw new Error('No authentication token');
      }

      // Fetch all appointments (staff can see all appointments)
      const response = await axios.get(getApiUrl('/staff/appointments'), {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data && Array.isArray(response.data)) {
        const appointmentsData: StaffAppointment[] = response.data.map((apt: any) => ({
          id: apt.id,
          patient: {
            id: apt.patient?.id || apt.patient_id,
            firstName: apt.patient?.first_name || apt.patient?.firstName || 'Unknown',
            lastName: apt.patient?.last_name || apt.patient?.lastName || 'Patient',
            email: apt.patient?.email || '',
            phoneNumber: apt.patient?.phone_number || apt.patient?.phoneNumber,
            profilePictureUrl: apt.patient?.profile_picture_url || apt.patient?.profilePictureUrl,
            profile_picture_url: apt.patient?.profile_picture_url || apt.patient?.profilePictureUrl,
            avatarUrl: apt.patient?.avatar_url || apt.patient?.avatarUrl,
            avatar: apt.patient?.avatar,
            profileImageUrl: apt.patient?.profile_image_url || apt.patient?.profileImageUrl,
            profileImage: apt.patient?.profile_image || apt.patient?.profileImage,
          },
          doctor: {
            id: apt.doctor?.id || apt.doctor_id,
            firstName: apt.doctor?.first_name || apt.doctor?.firstName || 'Dr.',
            lastName: apt.doctor?.last_name || apt.doctor?.lastName || 'Unknown',
            specialization: apt.doctor?.specialization || 'General',
          },
          appointmentDate: apt.appointment_date || apt.appointmentDate,
          appointmentTime: apt.appointment_time || apt.appointmentTime,
          status: apt.status || 'PENDING',
          reasonForVisit: apt.reason_for_visit || apt.reasonForVisit,
          notes: apt.notes,
          created_at: apt.created_at,
          updated_at: apt.updated_at,
        }));

        setAppointments(appointmentsData);
        setLastFetchTime(Date.now());

        // Calculate stats
        const newStats: AppointmentStats = {
          total: appointmentsData.length,
          pending: appointmentsData.filter(apt => apt.status === 'PENDING').length,
          approved: appointmentsData.filter(apt => apt.status === 'APPROVED').length,
          completed: appointmentsData.filter(apt => apt.status === 'COMPLETED').length,
          cancelled: appointmentsData.filter(apt => apt.status === 'CANCELLED').length,
        };
        setStats(newStats);
      } else {
        setAppointments([]);
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch appointments'));
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAppointmentStatus = useCallback(async (appointmentId: string, status: string, notes?: string) => {
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('No authentication token');
      }

      await axios.patch(
        getApiUrl(`/staff/appointments/${appointmentId}`),
        { status, notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh appointments after update
      await fetchAppointments();
    } catch (err) {
      console.error('Error updating appointment:', err);
      throw err;
    }
  }, [fetchAppointments]);

  useEffect(() => {
    if (user?.role === 'STAFF') {
      fetchAppointments();
      
      // Background refresh every 15 seconds for fresher data
      const interval = setInterval(() => {
        fetchAppointments(false);
      }, 15000);
      
      return () => clearInterval(interval);
    }
  }, [user, fetchAppointments]);

  // Realtime updates: listen to appointment events
  useEffect(() => {
    if (user?.role !== 'STAFF' || !socket) return;
    const handleCreated = () => fetchAppointments();
    const handleUpdated = () => fetchAppointments();
    socket.on('appointment:created', handleCreated);
    socket.on('appointment:updated', handleUpdated);
    return () => {
      socket.off('appointment:created', handleCreated);
      socket.off('appointment:updated', handleUpdated);
    };
  }, [user, socket, fetchAppointments]);

  return {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments: fetchAppointments,
    updateAppointmentStatus,
  };
}
