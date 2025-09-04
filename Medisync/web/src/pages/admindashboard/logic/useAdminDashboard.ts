import { useEffect, useState, useCallback } from 'react';
import { getDashboardStats, getRecentUsers } from '../../../services/adminService';

export interface DashboardStats {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  pendingAppointments: number;
  todayAppointments: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
}

export function useAdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalDoctors: 0,
    totalPatients: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    todayAppointments: 0,
  });
  const [recentUsers, setRecentUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const statsData = await getDashboardStats();
      const recentUsersData = await getRecentUsers();
      setStats(statsData);
      setRecentUsers(recentUsersData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return { stats, recentUsers, loading, fetchDashboardData };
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


