import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardStats, fetchDoctorQueue, fetchDoctorAppointments } from '../services/doctorService';

export interface DashboardStats {
  totalAppointments: number;
  filled: number;
  available: number;
  queueLength: number;
  nextPatientName: string;
  nextConsultation: string;
  activePatients: number;
  recentActivity: string[];
}

export const useDoctorDashboardData = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    filled: 0,
    available: 0,
    queueLength: 0,
    nextPatientName: '',
    nextConsultation: '',
    activePatients: 0,
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const safeUser = user as any;
    if (!safeUser?.id && !safeUser?.doctor_id) return;

    try {
      setError(null);
      
      // Try to fetch stats from the dedicated endpoint first
      try {
        const dashboardStats = await fetchDashboardStats();
        setStats(dashboardStats);
      } catch (statsError) {
        console.warn('Failed to fetch dashboard stats, falling back to individual endpoints:', statsError);
        
        // Fallback: Calculate stats from individual endpoints
        const doctorId = safeUser.doctor_id || safeUser.id; // Fallback for doctor ID
        
        const [appointments, queue] = await Promise.all([
          fetchDoctorAppointments(),
          fetchDoctorQueue(doctorId),
        ]);

        // Calculate derived stats
        const today = new Date().toISOString().split('T')[0];
        const todayAppointments = Array.isArray(appointments) 
          ? appointments.filter((appt: any) => appt.appointment_date === today)
          : [];
        
        const totalApps = todayAppointments.length;
        const completedApps = todayAppointments.filter((appt: any) => appt.status === 'COMPLETED').length;
        const pendingApps = totalApps - completedApps;
        
        const queueItems = Array.isArray(queue) ? queue : [];
        const waitingQueue = queueItems.filter((item: any) => item.status === 'WAITING');
        const nextPatient = waitingQueue.length > 0 ? waitingQueue[0].patient_name : 'None';
        
        const nextAppt = todayAppointments
          .filter((appt: any) => appt.status === 'PENDING' || appt.status === 'APPROVED')
          .sort((a: any, b: any) => a.start_time?.localeCompare(b.start_time))[0];
          
        setStats({
          totalAppointments: 20, // Assuming max capacity of 20
          filled: totalApps,
          available: 20 - totalApps,
          queueLength: waitingQueue.length,
          nextPatientName: nextPatient,
          nextConsultation: nextAppt ? nextAppt.start_time : 'None',
          activePatients: queueItems.length + totalApps, // Rough estimate
          recentActivity: ['System initialized'], // Placeholder
        });
      }
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  return {
    stats,
    loading,
    error,
    refreshing,
    onRefresh,
    user
  };
};
