import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, Alert, Text, TouchableOpacity } from 'react-native';
import {
  usePatientAppointments,
  usePatientAppointmentActions,
  PatientAppointment,
  AppointmentStatus
} from '../../shared_appointments';
import type { PatientAppointmentFilters as PatientAppointmentFiltersType } from '../../shared_appointments';
import {
  AppointmentList as PatientAppointmentList,
  AppointmentStatsComponent as PatientAppointmentStats,
  AppointmentTabs
} from '../../shared_appointments';
import { FloatingAppointmentAction } from '../../shared_appointments';
import { BookingFlow, DoctorDetails } from '../../shared_appointments';

export default function AppointmentsScreenBaseWeb() {
  const [filters, setFilters] = useState<PatientAppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [viewDoctor, setViewDoctor] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<string>('pending');
  const [isInitialized, setIsInitialized] = useState(false);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  } = usePatientAppointments({
    initialFilters: filters,
    autoRefresh: false, // Disable auto-refresh to prevent flashing
    refreshInterval: 30000
  });

  const {
    cancelWithReason,
    addNotesWithInput,
    showAppointmentDetails,
    confirmAction
  } = usePatientAppointmentActions();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: PatientAppointment) => {
    showAppointmentDetails(appointment);
  }, [showAppointmentDetails]);

  const handleAppointmentAction = useCallback((action: string, appointment: PatientAppointment) => {
    switch (action) {
      case 'cancel':
        cancelWithReason(appointment);
        break;
      case 'reschedule':
        Alert.alert(
          'Reschedule Appointment',
          'Reschedule functionality will be implemented in the booking modal.',
          [{ text: 'OK' }]
        );
        break;
      case 'checkin':
        confirmAction('checkin', appointment);
        break;
      case 'notes':
        addNotesWithInput(appointment);
        break;
      default:
        console.log('Unknown action:', action);
    }
  }, [cancelWithReason, confirmAction, addNotesWithInput]);

  const handleFiltersChange = useCallback((newFilters: PatientAppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

  const handleBookNewAppointment = useCallback(() => {
    console.log('Book appointment button clicked! (Web)');
    setShowBooking(true);
  }, []);

  // Tabs configuration for AppointmentTabs
  const tabsData = useMemo(() => [
    { id: 'pending', label: 'Pending', count: (stats as any)?.pending || 0 },
    { id: 'approved', label: 'Approved', count: (stats as any)?.approved || 0 },
    { id: 'today', label: 'Today', count: (stats as any)?.todayCount || 0 }
  ], [stats]);

  // Filter appointments based on active tab
  const filteredAppointments = useMemo(() => {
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
    }

    return filtered;
  }, [appointments, activeTab]);

  // Handle tab change
  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
  }, []);

  // Check if there are appointments today and set default tab
  React.useEffect(() => {
    if (appointments && appointments.length > 0 && !isInitialized && !loading) {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      const todayAppointments = appointments.filter(appointment => 
        appointment.appointmentDate === today
      );
      
      if (todayAppointments.length > 0) {
        // If there are appointments today, default to today view
        setActiveTab('today');
      } else {
        // If no appointments today, default to pending view
        setActiveTab('pending');
      }
      
      setIsInitialized(true);
    }
  }, [appointments, loading, isInitialized]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!showBooking && (
        <>
          <View style={styles.headerArea}>
            <PatientAppointmentStats
              stats={stats}
              loading={loading}
              variant="compact"
            />
          </View>
          
          <AppointmentTabs
            tabs={tabsData}
            activeTab={activeTab}
            onTabChange={handleTabChange}
          />
          
          <PatientAppointmentList
            appointments={filteredAppointments}
            loading={loading}
            onAppointmentPress={handleAppointmentPress}
            onAppointmentAction={handleAppointmentAction}
            showFilters={false}
            filters={filters}
            onFiltersChange={handleFiltersChange}
            variant="list"
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onEndReached={handleLoadMore}
          />
          <FloatingAppointmentAction onPress={handleBookNewAppointment} />
        </>
      )}

      {showBooking && (
        <View style={styles.bookingContainer}>
          <View style={styles.bookingHeader}>
            <Text style={styles.bookingTitle}>Book Appointment</Text>
            <TouchableOpacity onPress={() => setShowBooking(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
          <BookingFlow onViewDoctor={(d) => setViewDoctor(d)} />
        </View>
      )}

      {viewDoctor && (
        <View style={styles.detailsOverlay}>
          <View style={styles.detailsPanel}>
            <View style={styles.detailsHeader}>
              <Text style={styles.detailsTitle}>Doctor Details</Text>
              <TouchableOpacity onPress={() => setViewDoctor(null)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
            {/* Show details UI */}
            {/* @ts-ignore passing partial doctor */}
            <DoctorDetails doctor={viewDoctor} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  headerArea: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  bookingContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  bookingHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#f8fafc',
  },
  bookingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  closeBtnText: {
    color: '#111827',
    fontWeight: '600',
  },
  detailsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  detailsPanel: {
    width: '32%',
    minWidth: 360,
    height: '100%',
    backgroundColor: '#fff',
    borderLeftWidth: 1,
    borderLeftColor: '#e5e7eb',
    boxShadow: '-2px 0px 24px rgba(0,0,0,0.1)',
  },
  detailsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
});


