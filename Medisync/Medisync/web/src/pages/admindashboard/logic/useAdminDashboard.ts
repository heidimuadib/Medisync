import { useEffect, useState, useCallback } from 'react';
import { getDashboardStats, getRecentUsers, getAllDoctors } from '../../../services/adminService';
import { useSocket } from '../../../context/SocketContext';

export interface DashboardStats {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  totalRegisteredPatients: number;
  patientsWithRecords: number;
  totalAppointments: number;
  pendingAppointments: number;
  todayAppointments: number;
  completedAppointments: number;
  thisWeekAppointments: number;
  thisMonthAppointments: number;
  todayUsers: number;
  thisWeekUsers: number;
  thisMonthUsers: number;
  todayPatients: number;
  thisWeekPatients: number;
  thisMonthPatients: number;
  totalStaff: number;
  totalMedicalRecords: number;
  todayMedicalRecords: number;
  todayVitals: number;
  appointmentsByStatus?: Record<string, number>;
  queueStats?: {
    joinedQueue: number;
    servedPatients: number;
    noShows: number;
    avgWaitingTime: number;
    peakQueueDay: {
      date: string;
      count: number;
    } | null;
  };
  approvalRate?: number | null;
  avgLeadTime?: number | null;
  trend?: Array<{date: string, count: number, completed?: number, cancelled?: number}>;
  queueTrend?: Array<{date: string, joined: number, served: number}>;
}

export interface AdminUserRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
}

export function useAdminDashboard(filters: {doctorId?: string, month?: number, year?: number}, userFilters: {gender?: string} = {}) {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalDoctors: 0,
    totalPatients: 0,
    totalRegisteredPatients: 0,
    patientsWithRecords: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    todayAppointments: 0,
    completedAppointments: 0,
    thisWeekAppointments: 0,
    thisMonthAppointments: 0,
    todayUsers: 0,
    thisWeekUsers: 0,
    thisMonthUsers: 0,
    todayPatients: 0,
    thisWeekPatients: 0,
    thisMonthPatients: 0,
    totalStaff: 0,
    totalMedicalRecords: 0,
    todayMedicalRecords: 0,
    todayVitals: 0,
    appointmentsByStatus: {}
  });
  const [recentUsers, setRecentUsers] = useState<AdminUserRow[]>([]);
  const [allDoctors, setAllDoctors] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { socket, isConnected } = useSocket();

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const statsData = await getDashboardStats(filters, userFilters);
      const recentUsersData = await getRecentUsers();
      const doctorsData = await getAllDoctors();
      
      // Map doctor data to AdminUserRow interface
      // IMPORTANT: Use doctor.id (doctors.id) NOT userId (users.id) for filtering appointments
      // The appointments table uses doctor_id which references doctors.id, not users.id
      const mappedDoctors: AdminUserRow[] = (doctorsData || []).map((doctor: any) => {
        const doctorId = doctor.id || doctor.doctor_id;
        const firstName = doctor.firstName || doctor.first_name || '';
        const lastName = doctor.lastName || doctor.last_name || '';
        const email = doctor.email || '';
        
        if (!doctorId) {
          return null;
        }
        
        return {
          id: String(doctorId),
          email: email,
          first_name: firstName,
          last_name: lastName,
        role: 'DOCTOR',
        is_active: true
        };
      }).filter((doc: AdminUserRow | null): doc is AdminUserRow => doc !== null && doc.id !== '');
      
      setStats(statsData);
      setRecentUsers(recentUsersData);
      setAllDoctors(mappedDoctors);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, userFilters]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);
  
  // Real-time updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleUpdate = () => {
      fetchDashboardData();
    };

    socket.on('patient:vitals_recorded', handleUpdate);
    socket.on('medical_record:created', handleUpdate);
    socket.on('patient:created', handleUpdate);
    socket.on('user:status_changed', handleUpdate);
    socket.on('appointment:global_update', handleUpdate);
    socket.on('join', (data: any) => {
       if (data.room === 'staff:all') { }
    });

    // Join staff:all room to receive these broadcasts
    socket.emit('join', { room: 'staff:all' });

    return () => {
      socket.off('patient:vitals_recorded', handleUpdate);
      socket.off('medical_record:created', handleUpdate);
      socket.off('appointment:global_update', handleUpdate);
    };
  }, [socket, isConnected, fetchDashboardData]);

  return { stats, recentUsers, allDoctors, loading, fetchDashboardData };
}

export function getRoleColor(role: string): string {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    default: return '#64748b';
  }
}

export function getRoleChipColor(role: string): string {
  switch (role) {
    case 'ADMIN': return '#ef4444';
    case 'DOCTOR': return '#10b981';
    case 'PATIENT': return '#3b82f6';
    default: return '#64748b';
  }
}


