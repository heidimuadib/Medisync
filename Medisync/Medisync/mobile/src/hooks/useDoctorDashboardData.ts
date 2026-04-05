import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { fetchDashboardStats, fetchDoctorQueue, fetchDoctorAppointments } from '../services/doctorService';
import { useQueueContext } from '../screens/shared_queueing/context/QueueContext';

export interface DashboardStats {
  totalAppointments: number;
  filled: number;
  available: number;
  arrivedCount: number;
  finishedCount: number;
  cancelledCount: number;
  nowServing: string;
  nextPatientName: string;
  nextConsultation: string;
  activePatients: number;
  recentActivity: string[];
  approvedAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
}

export const useDoctorDashboardData = () => {
  const { user } = useAuth();
  const { doctorData, loading: queueLoading, refreshing: queueRefreshing, refreshQueue: globalRefreshQueue } = useQueueContext() as any;
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    filled: 0,
    available: 0,
    arrivedCount: 0,
    finishedCount: 0,
    cancelledCount: 0,
    nowServing: '',
    nextPatientName: '',
    nextConsultation: '',
    activePatients: 0,
    recentActivity: [],
    approvedAppointments: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const safeUser = user as any;
    if (!safeUser?.id && !safeUser?.doctor_id) return;

    try {
      setError(null);
      
      const doctorId = safeUser.doctor_id || safeUser.id; // Fallback for doctor ID
      
      const [appointmentsResponse] = await Promise.all([
        fetchDoctorAppointments(),
        globalRefreshQueue(true), // Ensure queue is also refreshed silently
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

      // Count approved and pending appointments (all time, not just today)
      const approvedCount = appointmentItems.filter((appt: any) => appt.status === 'APPROVED').length;
      const pendingCount = appointmentItems.filter((appt: any) => appt.status === 'PENDING').length;

      // Remaining = scheduled but not yet completed (never count cancelled-only days as "remaining")
      const remainingToday = Math.max(scheduledToday - completedToday, 0);

      // Handle both formats: direct array or object with queue property
      const queueItems = doctorData?.queue || [];
        
      const arrivedQueue = queueItems.filter((item: any) => item.status === 'ARRIVED');
      const finishedQueue = queueItems.filter((item: any) => item.status === 'DONE');
      const cancelledQueue = queueItems.filter((item: any) => item.status === 'CANCELLED');

      const servingQueue = queueItems.filter((item: any) => 
        item.status === 'IN_PROGRESS' || item.status === 'SERVING' || item.status === 'CONSULTING'
      );
      
      const waitingQueue = queueItems.filter((item: any) => 
        item.status === 'WAITING' || item.status === 'ARRIVED' || item.status === 'CALLING'
      );

      const nowServing = servingQueue.length > 0
        ? (servingQueue[0].patient_name || servingQueue[0].patientName || 'None')
        : 'None';

      const nextPatient = waitingQueue.length > 0
        ? (waitingQueue[0].patient_name || waitingQueue[0].patientName || 'None')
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
        arrivedCount: doctorData?.stats?.arrived || 0,
        finishedCount: doctorData?.stats?.done || 0,
        cancelledCount: doctorData?.stats?.cancelled || 0,
        nowServing: nowServing,
        nextPatientName: nextPatient,
        nextConsultation,
        activePatients: queueItems.length + totalToday,
        recentActivity: [],
        approvedAppointments: approvedCount,
        pendingAppointments: pendingCount,
        completedAppointments: completedToday,
      });
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [user, globalRefreshQueue, doctorData?.queue]);

  // Use the socket from context for real-time updates
  const { socket } = useSocket();

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time updates via Socket
  useEffect(() => {
    if (!socket || !user) return;

    const doctorId = (user as any).doctor_id || user.id;

    // Join the queue room for this doctor
    socket.emit('queue:join', { doctorId });

    const handleUpdate = () => {
      console.log('[useDoctorDashboardData] Socket trigger: Refreshing data');
      loadData();
    };

    // Listen for various queue and appointment events
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient_left', handleUpdate);
    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    socket.on('appointment:created', handleUpdate);
    socket.on('appointment:updated', handleUpdate);
    socket.on('appointment:staff_created', handleUpdate);
    socket.on('appointment:global_update', handleUpdate);
    socket.on('user:merged', handleUpdate); // Refresh when guest record merged after signup

    return () => {
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient_left', handleUpdate);
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('appointment:created', handleUpdate);
      socket.off('appointment:updated', handleUpdate);
      socket.off('appointment:staff_created', handleUpdate);
      socket.off('appointment:global_update', handleUpdate);
      socket.off('user:merged', handleUpdate);
      socket.emit('queue:leave', { doctorId });
    };
  }, [socket, user, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  return {
    stats,
    loading: loading && !doctorData?.queue?.length, // Only show loading if we have NO data at all
    error,
    refreshing: refreshing || queueRefreshing,
    onRefresh,
    user
  };
};
