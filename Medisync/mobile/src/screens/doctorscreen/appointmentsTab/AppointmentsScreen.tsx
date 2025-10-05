import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import {
  DoctorAppointment,
  BaseAppointment,
  UserRole,
  AppointmentFilters as AppointmentFiltersHook,
  DoctorAppointmentFilters as AppointmentFiltersType
} from '../../shared_appointments/types/appointment.types';
import { isMobile } from '../../shared_appointments/theme';
import {
  AppointmentList,
  AppointmentStats,
  AppointmentFilters as AppointmentFiltersComponent,
  AppointmentCalendar
} from '../../shared_appointments/ui';

export default function AppointmentsScreen() {
  const [filters, setFilters] = useState<AppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('card');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    loadMoreAppointments,
    hasMore
  } = useDoctorAppointments(filters, {
    autoRefresh: true,
    refreshInterval: 30000
  });

  const {
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason,
    getAvailableActions
  } = useAppointmentManagement(UserRole.DOCTOR);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: BaseAppointment) => {
    const doctorAppointment = appointment as DoctorAppointment;
    // Navigate to appointment details or show modal
    Alert.alert(
      'Appointment Details',
      `Patient: ${doctorAppointment.patient.firstName} ${doctorAppointment.patient.lastName}\n` +
      `Date: ${doctorAppointment.appointmentDate}\n` +
      `Status: ${doctorAppointment.status}\n` +
      `Reason: ${doctorAppointment.reasonForVisit || 'Not specified'}\n` +
      `Location: ${doctorAppointment.patient.address || 'Not specified'}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Add Notes', onPress: () => addNotesWithInput(doctorAppointment) }
      ]
    );
  }, [addNotesWithInput]);

  const handleAppointmentAction = useCallback((action: string, appointment: BaseAppointment) => {
    const doctorAppointment = appointment as DoctorAppointment;
    switch (action) {
      case 'start':
        updateStatusWithConfirmation(doctorAppointment, 'IN_PROGRESS' as any);
        break;
      case 'complete':
        updateStatusWithConfirmation(doctorAppointment, 'COMPLETED' as any);
        break;
      case 'cancel':
        cancelWithReason(doctorAppointment);
        break;
      case 'notes':
        addNotesWithInput(doctorAppointment);
        break;
      default:
        console.log('Unknown action:', action);
    }
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleViewModeChange = useCallback((mode: 'card' | 'calendar') => {
    setViewMode(mode);
  }, []);

  const handleMonthYearChange = useCallback((month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMoreAppointments();
    }
  }, [hasMore, loading, loadMoreAppointments]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Fixed Stats Section */}
      <View style={styles.fixedHeader}>
        <AppointmentStats 
          stats={stats} 
          loading={loading}
          variant="compact"
          userRole={UserRole.DOCTOR}
          doctorName="Dr. Smith"
        />
      </View>

      {/* Fixed Filters Section */}
      <View style={styles.fixedFilters}>
        <AppointmentFiltersComponent
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={() => setFilters({})}
          loading={loading}
          userRole={UserRole.DOCTOR}
          onViewModeChange={handleViewModeChange}
          onMonthYearChange={handleMonthYearChange}
        />
      </View>

      {/* Scrollable Content */}
      <View style={styles.scrollableContent}>
        {viewMode === 'card' ? (
          <AppointmentList
            appointments={appointments}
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
            userRole={UserRole.DOCTOR}
          />
        ) : (
          <AppointmentCalendar
            appointments={appointments}
            onAppointmentPress={handleAppointmentPress}
            userRole={UserRole.DOCTOR}
            loading={loading}
            currentMonth={currentMonth}
            currentYear={currentYear}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  fixedHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 2,
    paddingTop: 1,
    paddingBottom: 2,
    zIndex: 10,
  },
  fixedFilters: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 2,
    paddingBottom: 2,
    zIndex: 10,
  },
  scrollableContent: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    fontWeight: '500',
  },
});

