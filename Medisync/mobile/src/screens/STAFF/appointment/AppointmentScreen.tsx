import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentActions } from '../../shared_appointments/hooks/useAppointmentActions';
import { StaffAppointment, UserRole } from '../../shared_appointments/types/appointment.types';
import { AppointmentList, AppointmentStats } from '../../shared_appointments/ui/shared';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/staff';
import { StaffTheme, SectionHeader } from '../shared';


export default function StaffAppointmentScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments
  } = useStaffAppointments({}, { autoRefresh: false });

  const { updateStatus } = useAppointmentActions(UserRole.STAFF);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAppointments(); // Force refresh
    } finally {
      setRefreshing(false);
    }
  }, [refreshAppointments]);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' | 'pending' | 'approved' | 'completed' | 'cancelled' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'CANCELLED': return 'cancelled';
      case 'REJECTED': return 'cancelled';
      default: return 'info';
    }
  };

  const formatDate = (dateString: string): string => {
    const appointmentDate = new Date(dateString);
    return appointmentDate.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedAppointment(null);
  }, []);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string) => {
    setIsUpdatingStatus(appointmentId);
    
    try {
      // Optimistic update - update UI immediately
      if (selectedAppointment) {
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus as any } : null);
      }
      
      await updateStatus(appointmentId, newStatus as any);
      
      // Close modal after successful update
      setTimeout(() => {
        handleCloseModal();
      }, 500);
      
    } catch (error) {
      // Revert optimistic update on error
      if (selectedAppointment) {
        setSelectedAppointment(prev => prev ? { ...prev, status: selectedAppointment.status } : null);
      }
      Alert.alert('Error', 'Failed to update appointment status');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [updateStatus, handleCloseModal, selectedAppointment]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    setSelectedAppointment(appointment);
    setModalVisible(true);
  }, []);

  return (
    <View style={styles.container}>
      {/* Stats Overview */}
      <AppointmentStats 
        stats={stats}
        loading={loading}
        userRole={UserRole.STAFF}
        variant="default"
      />

      {/* Appointments List */}
      <AppointmentList
        appointments={appointments}
        loading={loading}
        onAppointmentPress={(appointment) => handleAppointmentPress(appointment as StaffAppointment)}
            refreshing={refreshing}
            onRefresh={handleRefresh}
        userRole={UserRole.STAFF}
        variant="list"
        emptyMessage="No appointments found for today"
        headerComponent={
        <SectionHeader 
          title="Recent Appointments" 
          subtitle={`${appointments.length} appointments found`}
          action={{
            label: 'Filter',
            onPress: () => console.log('Filter pressed')
          }}
        />
        }
      />

      {/* Appointment Details Modal */}
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        visible={modalVisible}
        onClose={handleCloseModal}
        onStatusUpdate={handleStatusUpdate}
        isUpdatingStatus={isUpdatingStatus}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },

});