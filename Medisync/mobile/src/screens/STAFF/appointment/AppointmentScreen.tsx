import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useStaffAppointments, StaffAppointment } from '../sharedLogic/useStaffAppointments';

export default function StaffAppointmentScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments,
    updateAppointmentStatus
  } = useStaffAppointments();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    Alert.alert(
      'Appointment Details',
      `Patient: ${appointment.patient.firstName} ${appointment.patient.lastName}\n` +
      `Doctor: ${appointment.doctor.firstName} ${appointment.doctor.lastName}\n` +
      `Date: ${appointment.appointmentDate}\n` +
      `Time: ${appointment.appointmentTime}\n` +
      `Status: ${appointment.status}\n` +
      `Reason: ${appointment.reasonForVisit || 'Not specified'}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Update Status', onPress: () => handleStatusUpdate(appointment) }
      ]
    );
  }, []);

  const handleStatusUpdate = useCallback((appointment: StaffAppointment) => {
    Alert.alert(
      'Update Status',
      'Select new status:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Approved', onPress: () => updateAppointmentStatus(appointment.id, 'APPROVED') },
        { text: 'Completed', onPress: () => updateAppointmentStatus(appointment.id, 'COMPLETED') },
        { text: 'Cancelled', onPress: () => updateAppointmentStatus(appointment.id, 'CANCELLED') },
      ]
    );
  }, [updateAppointmentStatus]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return '#fbbf24';
      case 'APPROVED': return '#3b82f6';
      case 'COMPLETED': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      case 'REJECTED': return '#ef4444';
      default: return '#6b7280';
    }
  };

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error.message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Stats Header */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Appointment Overview</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>
      </View>

      {/* Appointments List */}
      <ScrollView 
        style={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
            tintColor="#3b82f6"
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading appointments...</Text>
          </View>
        ) : appointments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No appointments found</Text>
          </View>
        ) : (
          appointments.map((appointment) => (
            <TouchableOpacity
              key={appointment.id}
              style={styles.appointmentCard}
              onPress={() => handleAppointmentPress(appointment)}
            >
              <View style={styles.appointmentHeader}>
                <Text style={styles.patientName}>
                  {appointment.patient.firstName} {appointment.patient.lastName}
                </Text>
                <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                  {appointment.status}
                </Text>
              </View>
              <Text style={styles.doctorName}>
                Dr. {appointment.doctor.firstName} {appointment.doctor.lastName} - {appointment.doctor.specialization}
              </Text>
              <Text style={styles.appointmentDateTime}>
                {appointment.appointmentDate} at {appointment.appointmentTime}
              </Text>
              {appointment.reasonForVisit && (
                <Text style={styles.reasonText}>
                  Reason: {appointment.reasonForVisit}
                </Text>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  statsContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
  appointmentCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  patientName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  doctorName: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  appointmentDateTime: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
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
