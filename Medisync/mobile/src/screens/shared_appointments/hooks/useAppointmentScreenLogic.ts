import { useState, useCallback, useEffect } from 'react';
import { PatientAppointment, AppointmentStatus } from '../types/appointment.types';
import type { PatientAppointmentFilters } from '../types/appointment.types';

export const useAppointmentScreenLogic = () => {
  const [filters, setFilters] = useState<PatientAppointmentFilters>({ status: AppointmentStatus.PENDING }); // Start with pending filter
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [isInitialized, setIsInitialized] = useState(false);

  // Track filters state changes

  // Handle tab change - optimized to prevent lag
  const handleTabChange = useCallback((tabId: string) => {
    // Update active tab immediately for instant UI feedback
    setActiveTab(tabId);
    
    // Convert tab to backend filters
    let newFilters: PatientAppointmentFilters = {};
    
    if (tabId === 'pending') {
      newFilters.status = AppointmentStatus.PENDING;
    } else if (tabId === 'approved') {
      newFilters.status = AppointmentStatus.APPROVED;
    } else if (tabId === 'today') {
      const today = new Date().toISOString().split('T')[0];
      newFilters.dateFrom = today;
      newFilters.dateTo = today;
    } else if (tabId === 'past') {
      newFilters.showPast = true;
      newFilters.status = 'COMPLETED,REJECTED,CANCELLED'; // Include cancelled appointments in past tab
    }
    
    // Update filters immediately (no delay needed - React handles batching)
    setFilters(newFilters);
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
    { id: 'past', label: 'History', count: (stats?.completed || 0) + (stats?.rejected || 0) + (stats?.cancelled || 0) }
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
