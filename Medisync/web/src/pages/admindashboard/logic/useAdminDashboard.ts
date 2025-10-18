import { useEffect, useState, useCallback } from 'react';
import { getDashboardStats, getRecentUsers, getAllDoctors } from '../../../services/adminService';

export interface DashboardStats {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  pendingAppointments: number;
  todayAppointments: number;
  completedAppointments: number;
  thisWeekAppointments: number;
  thisMonthAppointments: number;
  appointmentsByStatus?: Record<string, number>;
  queueStats?: {
    servedPatients: number;
    cancelled: number;
    avgWaitingTime: number;
    peakQueueDay: {
      date: string;
      count: number;
    } | null;
  };
  approvalRate?: number | null;
  avgLeadTime?: number | null;
  trend?: Array<{date: string, count: number}>;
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
    totalAppointments: 0,
    pendingAppointments: 0,
    todayAppointments: 0,
    completedAppointments: 0,
    thisWeekAppointments: 0,
    thisMonthAppointments: 0,
    appointmentsByStatus: {}
  });
  const [recentUsers, setRecentUsers] = useState<AdminUserRow[]>([]);
  const [allDoctors, setAllDoctors] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const statsData = await getDashboardStats(filters, userFilters);
      const recentUsersData = await getRecentUsers();
      const doctorsData = await getAllDoctors();
      
      // Map doctor data to AdminUserRow interface
      const mappedDoctors: AdminUserRow[] = doctorsData.map((doctor: any) => ({
        id: doctor.doctor_id, // Fix! Use the true doctor_id from doctors table
        email: doctor.email,
        first_name: doctor.first_name,
        last_name: doctor.last_name,
        role: 'DOCTOR',
        is_active: true
      }));
      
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


