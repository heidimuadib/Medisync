import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useDoctorAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentManagement } from '../../shared_appointments/hooks/useAppointmentActions';
import {
  DoctorAppointment,
  UserRole,
  AppointmentFilters as AppointmentFiltersHook,
  DoctorAppointmentFilters as AppointmentFiltersType
} from '../../shared_appointments/types/appointment.types';
import { isMobile } from '../../shared_appointments/theme';
import {
  DoctorAppointmentList as AppointmentList,
  AppointmentStats,
  AppointmentFilters as AppointmentFiltersComponent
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

  const handleAppointmentPress = useCallback((appointment: DoctorAppointment) => {
    // Navigate to appointment details or show modal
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
        console.log('Unknown action:', action);
    }
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  const handleFiltersChange = useCallback((newFilters: AppointmentFiltersType) => {
    setFilters(newFilters);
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
        headerComponent={
          <View>
            <Text style={styles.sectionTitle}>Appointments</Text>
            <AppointmentStats 
              stats={stats} 
              loading={loading}
              variant="compact"
              userRole={UserRole.DOCTOR}
            />
            <AppointmentFiltersComponent
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onReset={() => handleFiltersChange({})}
              loading={loading}
            />
          </View>
        }
      />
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

