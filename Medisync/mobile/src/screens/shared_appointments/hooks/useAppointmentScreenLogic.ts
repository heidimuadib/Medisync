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
    console.log('[useAppointmentScreenLogic] Switching to tab:', tabId);
    // Update active tab immediately for instant UI feedback
    setActiveTab(tabId);
    
    // Convert tab to backend filters
    let newFilters: PatientAppointmentFilters = {};
    
    if (tabId === 'pending') {
      newFilters.status = AppointmentStatus.PENDING;
    } else if (tabId === 'approved') {
      newFilters.status = AppointmentStatus.APPROVED;
    } else if (tabId === 'today') {
      // Use local date instead of UTC and let backend filter by date only.
      // We will enforce active-status filtering on the client side to avoid
      // complex multi-status query strings that can cause backend errors.
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      newFilters.dateFrom = today;
      newFilters.dateTo = today;
    } else if (tabId === 'past') {
      // History tab: explicitly request terminal statuses
      newFilters.showPast = true;
      newFilters.status = 'COMPLETED,REJECTED,CANCELLED,EXPIRED,NO_SHOW,RESCHEDULED';
    }
    
    console.log('[useAppointmentScreenLogic] New filters:', newFilters);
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
    { id: 'past', label: 'History', count: (stats?.completed || 0) + (stats?.rejected || 0) + (stats?.cancelled || 0) + (stats?.expired || 0) + (stats?.noShow || 0) + (stats?.rescheduled || 0) }
  ], []);

  // Filter appointments based on active tab
  const filterAppointments = useCallback((appointments: PatientAppointment[]) => {
    if (!appointments) return [];
    
    // For 'today' tab, we still filter client-side to be extra safe
    if (activeTab === 'today') {
      // Backend already filters by dateFrom/dateTo, so we primarily need to filter STATUS here
      // to ensure we don't show Cancelled/Rejected/Expired in the Today tab.
      
      const activeStatuses = [
        AppointmentStatus.PENDING, 
        AppointmentStatus.APPROVED, 
        AppointmentStatus.IN_PROGRESS, 
        AppointmentStatus.SCHEDULED
      ];
      
      return appointments.filter(apt => activeStatuses.includes(apt.status));
    }
    
    // For other tabs, backend filtering is usually sufficient, but we can double check
    if (activeTab === 'pending') {
      return appointments.filter(apt => apt.status === AppointmentStatus.PENDING);
    }
    
    if (activeTab === 'approved') {
      return appointments.filter(apt => apt.status === AppointmentStatus.APPROVED);
    }

    if (activeTab === 'past') {
      const historyStatuses = [
        AppointmentStatus.COMPLETED,
        AppointmentStatus.REJECTED,
        AppointmentStatus.CANCELLED,
        AppointmentStatus.EXPIRED,
        AppointmentStatus.NO_SHOW,
        AppointmentStatus.RESCHEDULED,
      ];
      return appointments.filter(apt => historyStatuses.includes(apt.status));
    }
    
    return appointments;
  }, [activeTab]);

  // Check if there are appointments today and set default tab
  const checkAndSetDefaultTab = useCallback((appointments: PatientAppointment[], loading: boolean) => {
    if (appointments && appointments.length > 0 && !isInitialized && !loading) {
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      const todayAppointments = appointments.filter(appointment => 
        appointment.appointmentDate === today
      );
      
      if (todayAppointments.length > 0) {
        // If there are appointments today, default to today view
        setActiveTab('today');
        
        // Also update filters to match 'today' tab
        const newFilters: PatientAppointmentFilters = {};
        newFilters.dateFrom = today;
        newFilters.dateTo = today;
        setFilters(newFilters);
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
