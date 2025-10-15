import { useState, useCallback, useEffect } from 'react';
import { PatientAppointment, AppointmentStatus } from '../types/appointment.types';
import type { PatientAppointmentFilters } from '../types/appointment.types';

export const useAppointmentScreenLogic = () => {
  const [filters, setFilters] = useState<PatientAppointmentFilters>({ status: 'PENDING' }); // Start with pending filter
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [isInitialized, setIsInitialized] = useState(false);

  // Debug filters state changes
  useEffect(() => {
    console.log('🔍 Filters state changed to:', filters);
  }, [filters]);

  // Handle tab change
  const handleTabChange = useCallback((tabId: string) => {
    console.log('🔍 Tab changed to:', tabId);
    setActiveTab(tabId);
    
    // Convert tab to backend filters
    let newFilters: PatientAppointmentFilters = {};
    
    if (tabId === 'pending') {
      newFilters.status = 'PENDING';
      console.log('🔍 Setting filters for pending:', newFilters);
    } else if (tabId === 'approved') {
      newFilters.status = 'APPROVED';
      console.log('🔍 Setting filters for approved:', newFilters);
    } else if (tabId === 'today') {
      const today = new Date().toISOString().split('T')[0];
      newFilters.dateFrom = today;
      newFilters.dateTo = today;
      console.log('🔍 Setting filters for today:', newFilters);
    } else if (tabId === 'past') {
      const today = new Date().toISOString().split('T')[0];
      newFilters.dateTo = today;
      newFilters.showPast = true;
      newFilters.status = 'COMPLETED';
      console.log('🔍 Setting filters for past:', newFilters);
    }
    
    console.log('🔍 Final filters to be set:', newFilters);
    setFilters(newFilters);
  }, []);

  // Handle filters change
  const handleFiltersChange = useCallback((newFilters: PatientAppointmentFilters) => {
    console.log('🔍 handleFiltersChange called with:', newFilters);
    setFilters(newFilters);
  }, []);

  // Tab configuration
  const getTabsData = useCallback((stats: any) => [
    { id: 'pending', label: 'Pending', count: stats?.pending || 0 },
    { id: 'approved', label: 'Approved', count: stats?.approved || 0 },
    { id: 'today', label: 'Today', count: stats?.todayCount || 0 },
    { id: 'past', label: 'Past', count: stats?.completed || 0 }
  ], []);

  // Filter appointments based on active tab (now handled by backend)
  const filterAppointments = useCallback((appointments: PatientAppointment[]) => {
    // No client-side filtering needed - backend handles it
    return appointments || [];
  }, []);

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
