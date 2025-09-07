import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { 
  useDoctorAppointments, 
  useAppointmentManagement,
  DoctorAppointment,
  isMobile
} from '../sharedLogic/appointments';
import type { AppointmentFilters as AppointmentFiltersType } from '../sharedLogic/appointments';
import { 
  AppointmentList, 
  AppointmentStats,
  AppointmentFilters
} from '../sharedUI/appointments';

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
  } = useDoctorAppointments({
    initialFilters: filters,
    autoRefresh: true,
    refreshInterval: 30000
  });

  const {
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason,
    getAvailableActions
  } = useAppointmentManagement();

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
      `Time: ${appointment.appointmentTime}\n` +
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
            <AppointmentStats 
              stats={stats} 
              loading={loading}
              variant="compact"
            />
            <AppointmentFilters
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

