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
        
        const [appointmentsResponse, queue] = await Promise.all([
          fetchDoctorAppointments(),
          fetchDoctorQueue(doctorId),
        ]);

        const appointmentsData: any = appointmentsResponse;
        const appointmentItems: any[] = Array.isArray(appointmentsData)
          ? appointmentsData
          : appointmentsData?.appointments || [];

        const apiStats = !Array.isArray(appointmentsData) ? appointmentsData?.stats : undefined;

        const today = new Date().toISOString().split('T')[0];

        const todayAppointments = appointmentItems.filter((appt: any) => {
          const date = appt.appointmentDate || appt.appointment_date;
          return date === today;
        });

        const totalTodayFromStats = typeof apiStats?.todayCount === 'number'
          ? apiStats.todayCount
          : undefined;

        // All appointments today (any status)
        const totalToday = totalTodayFromStats ?? todayAppointments.length;

        // Scheduled today = only ACTIVE statuses (exclude cancelled/rejected/etc.)
        const activeStatuses = ['SCHEDULED', 'PENDING', 'APPROVED', 'IN_PROGRESS'];
        const scheduledToday = todayAppointments.filter((appt: any) =>
          activeStatuses.includes(appt.status)
        ).length;

        // Filled = how many of today's appointments are already completed
        const completedToday = todayAppointments.filter((appt: any) => appt.status === 'COMPLETED').length;

        // Remaining = scheduled but not yet completed (never count cancelled-only days as "remaining")
        const remainingToday = Math.max(scheduledToday - completedToday, 0);

        const queueItems = Array.isArray(queue) ? queue : [];
        const waitingQueue = queueItems.filter((item: any) => item.status === 'WAITING');
        const nextPatient = waitingQueue.length > 0
          ? (waitingQueue[0].patient_name || waitingQueue[0].patientName || 'Unknown')
          : 'None';

        const upcomingAppointments = appointmentItems
          .filter((appt: any) => {
            const date = appt.appointmentDate || appt.appointment_date;
            return date && date >= today;
          })
          .sort((a: any, b: any) => {
            const aDate = a.appointmentDate || a.appointment_date || '';
            const bDate = b.appointmentDate || b.appointment_date || '';
            return aDate.localeCompare(bDate);
          });

        const nextAppt = upcomingAppointments[0];

        const nextConsultation = nextAppt
          ? (nextAppt.appointmentTime || nextAppt.appointment_time || nextAppt.appointmentDate || nextAppt.appointment_date)
          : 'None';
          
        setStats({
          // Scheduled = active appointments today (SCHEDULED/PENDING/APPROVED/IN_PROGRESS)
          totalAppointments: scheduledToday,
          // Completed = appointments for today marked COMPLETED
          filled: completedToday,
          // Remaining = scheduled - completed (never includes cancelled-only)
          available: remainingToday,
          queueLength: waitingQueue.length,
          nextPatientName: nextPatient,
          nextConsultation,
          activePatients: queueItems.length + totalToday,
          recentActivity: [],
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
