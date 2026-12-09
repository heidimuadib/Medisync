import { useState, useMemo, useEffect, useCallback } from 'react';
import api from '../../../../api';

export interface Patient {
  id: string;
  name: string;
  ticketNumber: string;
  status: 'SERVING' | 'WAITING' | 'NEXT' | 'COMPLETED' | 'ARRIVED' | 'CALLING' | 'DONE' | 'SKIPPED' | 'CANCELLED';
}

export interface DashboardAppointment {
  id: string;
  patientName: string;
  time: string;
  status: 'PENDING' | 'APPROVED' | 'CANCELLED' | 'COMPLETED';
  doctor: string;
}

export interface ActivityLog {
  id: string;
  message: string;
  time: string;
  type: 'QUEUE' | 'APPT' | 'SYSTEM';
}

export const useStaffDashboardState = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [queue, setQueue] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<DashboardAppointment[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [queueRes, apptRes] = await Promise.all([
        api.get('/staff/queue'),
        api.get(`/staff/appointments?dateFrom=${today}&dateTo=${today}`)
      ]);

      // Map Queue Data
      const todayQueue = Array.isArray(queueRes.data) ? queueRes.data : (queueRes.data.queueEntries || []);
      const mappedQueue: Patient[] = todayQueue.map((q: any) => ({
        id: q.id,
        name: `${q.patient_first_name} ${q.patient_last_name}`,
        ticketNumber: q.queue_number,
        status: q.status
      }));
      setQueue(mappedQueue);

      // Map Appointment Data
      const todayAppts = Array.isArray(apptRes.data) ? apptRes.data : (apptRes.data.appointments || []);
      const mappedAppts: DashboardAppointment[] = todayAppts.map((a: any) => ({
        id: a.id,
        patientName: `${a.primary_user_first_name || a.patient_first_name} ${a.primary_user_last_name || a.patient_last_name}`,
        time: new Date(a.appointment_date || a.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: a.status,
        doctor: `Dr. ${a.doctor_last_name}`
      }));
      setAppointments(mappedAppts);

      // Activity log from real data only — counts, never a status claim.
      const newActivities: ActivityLog[] = [];

      if (todayQueue.length > 0) {
        const servingCount = todayQueue.filter((q: any) => q.status === 'SERVING').length;
        if (servingCount > 0) {
          newActivities.push({ id: 'q-1', message: `${servingCount} patient${servingCount === 1 ? '' : 's'} currently being served`, time: 'Live', type: 'QUEUE' });
        } else {
          newActivities.push({ id: 'q-2', message: `New queue activity detected`, time: 'Recently', type: 'QUEUE' });
        }
      }

      const pendingAppts = todayAppts.filter((a: any) => a.status === 'PENDING').length;
      if (pendingAppts > 0) {
        newActivities.push({ id: 'a-1', message: `${pendingAppts} appointment${pendingAppts === 1 ? '' : 's'} awaiting approval`, time: 'Recently', type: 'APPT' });
      }

      setActivities(newActivities);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
      setError('Could not load the live queue — the clinic system is unreachable right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch and Polling
  useEffect(() => {
    fetchData();
    const poll = setInterval(fetchData, 10000); // Polling every 10s for "live" feel
    return () => clearInterval(poll);
  }, [fetchData]);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => ({
    totalQueue: queue.length,
    waiting: queue.filter(p => !['COMPLETED', 'DONE', 'SERVING'].includes(p.status)).length,
    serving: queue.filter(p => p.status === 'SERVING').length,
    completed: queue.filter(p => p.status === 'DONE' || p.status === 'COMPLETED').length,
    todayAppts: appointments.length
  }), [queue, appointments]);

  const handleCallNext = async () => {
    const nextPatient = queue.find(p => p.status === 'WAITING' || p.status === 'ARRIVED');
    if (nextPatient) {
      try {
        await api.post(`/staff/queue/${nextPatient.id}/call`);
        fetchData();
      } catch (err) {
        console.error('Failed to call patient', err);
      }
    }
  };

  const handleApproveAppt = async (id: string) => {
    try {
      await api.patch(`/staff/appointments/${id}`, { status: 'APPROVED' });
      fetchData();
    } catch (err) {
      console.error('Failed to approve appointment', err);
    }
  };

  const handleCancelAppt = async (id: string) => {
    try {
      await api.patch(`/staff/appointments/${id}`, { status: 'CANCELLED' });
      fetchData();
    } catch (err) {
      console.error('Failed to cancel appointment', err);
    }
  };

  return {
    currentTime,
    stats,
    queue,
    appointments,
    activities,
    loading,
    error,
    fetchData,
    handleCallNext,
    handleApproveAppt,
    handleCancelAppt
  };
};
