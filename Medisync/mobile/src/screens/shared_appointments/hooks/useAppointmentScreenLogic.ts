import { useState, useCallback } from 'react';
import { PatientAppointment, AppointmentStatus } from '../types/appointment.types';
import type { PatientAppointmentFilters } from '../types/appointment.types';

export const useAppointmentScreenLogic = () => {
  const [filters, setFilters] = useState<PatientAppointmentFilters>({});
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [isInitialized, setIsInitialized] = useState(false);

  // Handle tab change
  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
  }, []);

  // Handle filters change
  const handleFiltersChange = useCallback((newFilters: PatientAppointmentFilters) => {
    setFilters(newFilters);
  }, []);

  // Tab configuration
  const getTabsData = useCallback((stats: any) => [
    { id: 'pending', label: 'Pending', count: stats?.pending || 0 },
    { id: 'approved', label: 'Approved', count: stats?.approved || 0 },
    { id: 'today', label: 'Today', count: stats?.todayCount || 0 },
    { id: 'past', label: 'Past', count: stats?.completed || 0 }
  ], []);

  // Filter appointments based on active tab
  const filterAppointments = useCallback((appointments: PatientAppointment[]) => {
    let filtered = appointments || [];

    // Filter by status based on active tab
    if (activeTab === 'pending') {
      filtered = filtered.filter(appointment => 
        appointment.status === AppointmentStatus.SCHEDULED || 
        appointment.status === 'PENDING' as any
      );
    } else if (activeTab === 'approved') {
      filtered = filtered.filter(appointment => 
        appointment.status === AppointmentStatus.COMPLETED || 
        appointment.status === 'APPROVED' as any ||
        appointment.status === AppointmentStatus.IN_PROGRESS
      );
    } else if (activeTab === 'today') {
      // For today tab, show all appointments for today regardless of status
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      filtered = filtered.filter(appointment => 
        appointment.appointmentDate === today
      );
    } else if (activeTab === 'past') {
      // For past tab, show completed appointments
      filtered = filtered.filter(appointment => 
        appointment.status === AppointmentStatus.COMPLETED
      );
    }

    return filtered;
  }, [activeTab]);

  // Check if there are appointments today and set default tab
  const checkAndSetDefaultTab = useCallback((appointments: PatientAppointment[], loading: boolean) => {
    if (appointments && appointments.length > 0 && !isInitialized && !loading) {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      const todayAppointments = appointments.filter(appointment => 
        appointment.appointmentDate === today
      );
      
      if (todayAppointments.length > 0) {
        // If there are appointments today, default to today view
        setActiveTab('today');
      }
      setIsInitialized(true);
    }
  }, [isInitialized]);

  return {
    // State
    filters,
    refreshing,
    activeTab,
    isInitialized,
    
    // Setters
    setFilters,
    setRefreshing,
    setActiveTab,
    setIsInitialized,
    
    // Handlers
    handleTabChange,
    handleFiltersChange,
    
    // Utilities
    getTabsData,
    filterAppointments,
    checkAndSetDefaultTab,
  };
};
