import { useState, useMemo, useEffect } from 'react';

export interface Patient {
  id: string;
  name: string;
  ticketNumber: string;
  waitTime: string;
  status: 'SERVING' | 'WAITING' | 'NEXT' | 'COMPLETED';
}

export interface DashboardAppointment {
  id: string;
  patientName: string;
  time: string;
  status: 'PENDING' | 'APPROVED' | 'CANCELLED';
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
  const [queue, setQueue] = useState<Patient[]>([
    { id: '1', name: 'Maria Santos', ticketNumber: 'A-102', waitTime: '12m', status: 'SERVING' },
    { id: '2', name: 'James Doe', ticketNumber: 'A-103', waitTime: '8m', status: 'NEXT' },
    { id: '3', name: 'Juan Dela Cruz', ticketNumber: 'B-045', waitTime: '15m', status: 'WAITING' },
    { id: '4', name: 'Sarah Lee', ticketNumber: 'B-046', waitTime: '20m', status: 'WAITING' },
    { id: '5', name: 'Robert Tan', ticketNumber: 'A-104', waitTime: '25m', status: 'WAITING' },
  ]);

  const [appointments, setAppointments] = useState<DashboardAppointment[]>([
    { id: '101', patientName: 'Antonio Luna', time: '10:30 AM', status: 'PENDING', doctor: 'Dr. Rizal' },
    { id: '102', patientName: 'Emilio Aguinaldo', time: '11:00 AM', status: 'APPROVED', doctor: 'Dr. Mabini' },
    { id: '103', patientName: 'Melchora Aquino', time: '01:30 PM', status: 'PENDING', doctor: 'Dr. Rizal' },
  ]);

  const [activities, setActivities] = useState<ActivityLog[]>([
    { id: 'a1', message: 'Patient A-102 moved to Serving', time: '2m ago', type: 'QUEUE' },
    { id: 'a2', message: 'New appointment request: Melchora Aquino', time: '5m ago', type: 'APPT' },
    { id: 'a3', message: 'Dr. Rizal started session with Maria Santos', time: '10m ago', type: 'SYSTEM' },
  ]);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => ({
    totalQueue: 24,
    waiting: queue.filter(p => p.status === 'WAITING' || p.status === 'NEXT').length,
    serving: queue.filter(p => p.status === 'SERVING').length,
    completed: 42,
    todayAppts: 18
  }), [queue]);

  const handleCallNext = () => {
    // Mock logic: Move NEXT to SERVING
    const nextPatient = queue.find(p => p.status === 'NEXT');
    if (nextPatient) {
      setQueue(prev => prev.map(p => {
        if (p.id === nextPatient.id) return { ...p, status: 'SERVING' };
        if (p.status === 'SERVING') return { ...p, status: 'COMPLETED' };
        return p;
      }));
    }
  };

  const handleApproveAppt = (id: string) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'APPROVED' } : a));
  };

  const handleCancelAppt = (id: string) => {
    setAppointments(prev => prev.filter(a => a.id !== id));
  };

  return {
    currentTime,
    stats,
    queue,
    appointments,
    activities,
    handleCallNext,
    handleApproveAppt,
    handleCancelAppt
  };
};
