import { useState, useEffect, useMemo } from 'react';
import api from '../../../../api';
import type { Appointment, AppointmentStats } from './appointmentTypes';

export const useStaffAppointments = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().getMonth().toString()); // Default to current month
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [viewMode, setViewMode] = useState<'cards' | 'calendar'>('calendar');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Calendar specific state
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const response = await api.get('/staff/appointments');
      setAppointments(response.data || []);
    } catch (err) {
      console.error('Failed to fetch appointments', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    let result = [...appointments];
    
    // Status Filter
    if (statusFilter !== 'ALL') {
      result = result.filter(a => a.status?.toUpperCase() === statusFilter);
    }

    // Search Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a =>
        `${a.patient_first_name} ${a.patient_last_name}`.toLowerCase().includes(q) ||
        (a.patient_email || '').toLowerCase().includes(q) ||
        (a.reason_for_visit || '').toLowerCase().includes(q)
      );
    }

    // Year Filter
    result = result.filter(a => a.appointment_date.startsWith(selectedYear));

    // Month Filter
    if (selectedMonth !== 'ALL') {
      const monthPrefix = `${selectedYear}-${(parseInt(selectedMonth) + 1).toString().padStart(2, '0')}`;
      result = result.filter(a => a.appointment_date.startsWith(monthPrefix));
    }

    return result;
  }, [appointments, statusFilter, searchQuery, selectedMonth, selectedYear]);

  const stats = useMemo(() => {
    const s: AppointmentStats = { total: 0, PENDING: 0, APPROVED: 0, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0 };
    filtered.forEach(a => {
      const st = a.status?.toUpperCase();
      s.total++;
      if (st && st in s) (s as any)[st]++;
    });
    return s;
  }, [filtered]);

  const handleUpdateStatus = async (id: string, status: string, reason?: string) => {
    try {
      await api.patch(`/staff/appointments/${id}`, { status, reason });
      await fetchAppointments();
      return true;
    } catch (err) {
      console.error('Failed to update status', err);
      return false;
    }
  };

  return {
    appointments,
    filtered,
    stats,
    loading,
    searchQuery, setSearchQuery,
    statusFilter, setStatusFilter,
    selectedMonth, setSelectedMonth,
    selectedYear, setSelectedYear,
    viewMode, setViewMode,
    isAddModalOpen, setIsAddModalOpen,
    calMonth, setCalMonth,
    calYear, setCalYear,
    fetchAppointments,
    handleUpdateStatus
  };
};
