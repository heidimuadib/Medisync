import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import {
  DoctorAppointment,
  UserRole,
  AppointmentFilters as AppointmentFiltersHook,
  DoctorAppointmentFilters as AppointmentFiltersType
} from '../../shared_appointments/types/appointment.types';
import {
  AppointmentStats,
  AppointmentFilters as AppointmentFiltersComponent,
  DoctorAppointmentList as AppointmentList
} from '../../shared_appointments/ui';

export default function AppointmentsScreen() {
  const [filters, setFilters] = useState<AppointmentFiltersType>({});
  const [refreshing, setRefreshing] = useState(false);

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
    cancelWithReason
  } = useAppointmentManagement(UserRole.DOCTOR);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: DoctorAppointment) => {
    Alert.alert(
      'Appointment Details',
      `Patient: ${appointment.patient.firstName} ${appointment.patient.lastName}\n` +
      `Date: ${appointment.appointmentDate}\n` +
      `Status: ${appointment.status}\n` +
      `Reason: ${appointment.reasonForVisit || 'Not specified'}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Add Notes', onPress: () => addNotesWithInput(appointment) }
      ]
    );
  }, [addNotesWithInput]);

  const handleAppointmentAction = useCallback((action: string, appointment: DoctorAppointment) => {
    switch (action) {
      case 'start':
        updateStatusWithConfirmation(appointment, 'IN_PROGRESS' as any);
        break;
      case 'complete':
        updateStatusWithConfirmation(appointment, 'COMPLETED' as any);
        break;
      case 'cancel':
        cancelWithReason(appointment);
        break;
      case 'notes':
        addNotesWithInput(appointment);
        break;
      default:
        break;
    }
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({});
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
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3B82F6']}
            tintColor="#3B82F6"
          />
        }
        onScroll={({ nativeEvent }) => {
          const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
          const paddingToBottom = 20;
          if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
            handleLoadMore();
          }
        }}
        scrollEventThrottle={400}
      >
        <Text style={styles.sectionTitle}>Appointments</Text>
        <AppointmentStats 
          stats={stats} 
          loading={loading}
          variant="detailed"
          userRole={UserRole.DOCTOR}
        />

        <AppointmentFiltersComponent
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleResetFilters}
          loading={loading}
        />

        <AppointmentList
          appointments={appointments}
          loading={loading}
          onAppointmentPress={handleAppointmentPress}
          onAppointmentAction={handleAppointmentAction}
          showFilters={false}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          variant="list"
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  scrollView: {
    flex: 1,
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
  },
});

