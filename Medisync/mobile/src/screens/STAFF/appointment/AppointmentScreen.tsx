import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentActions } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
import { StaffAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../shared_appointments/types/appointment.types';
import { AppointmentList, AppointmentStats } from '../../shared_appointments/ui/shared';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/staff';
import { StaffTheme } from '../shared';
import { useSocket } from '../../../context/SocketContext';


export default function StaffAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const { connectSocket, isConnected, socket } = useSocket();
  // Ensure socket connection
  React.useEffect(() => {
    connectSocket();
  }, [connectSocket]);

  const currentYear = new Date().getFullYear();
  const [filters, setFilters] = useState<AppointmentFilters>({
    status: AppointmentStatus.PENDING,
    dateFrom: `${currentYear}-01-01`,
    dateTo: `${currentYear}-12-31`,
  });
  
  // Modal and UI state
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const {
    appointments,
    stats,
    loading,
    error,
    refreshAppointments
  } = useStaffAppointments(filters, {}); // remove autoRefresh and refreshInterval

  // Direct socket event listeners to force refresh in real-time
  React.useEffect(() => {
    if (!socket || !isConnected) return;
    const handler = () => {
      refreshAppointments();
    };
    socket.on('appointment:created', handler);
    socket.on('appointment:updated', handler);
    socket.on('appointment:cancelled', handler);
    socket.on('appointment:new_booking', handler);
    socket.on('appointment:pending_approval', handler);
    return () => {
      socket.off('appointment:created', handler);
      socket.off('appointment:updated', handler);
      socket.off('appointment:cancelled', handler);
      socket.off('appointment:new_booking', handler);
      socket.off('appointment:pending_approval', handler);
    };
  }, [socket, isConnected, refreshAppointments]);

  const { updateStatus } = useAppointmentActions(UserRole.STAFF);
  
  // Enable real-time socket updates for staff appointments
  useAppointmentSocket();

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

  const handleFiltersChange = useCallback((newFilters: AppointmentFilters) => {
    setFilters(newFilters);
  }, []);

  const handleCreateAppointment = useCallback(() => {
    Alert.alert(
      'Create Appointment',
      'This feature allows staff to create appointments for patients. In a real app, this would open a booking form.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Open Booking Form', 
          onPress: () => {
            // In a real app, this would navigate to a booking screen
            Alert.alert('Info', 'Booking form would open here with patient selection, doctor selection, and date/time picker.');
          }
        }
      ]
    );
  }, []);

  return (
    <View style={[styles.container, { paddingTop: Platform.OS !== 'web' ? Math.max(insets.top, 8) : 0 }] }>
      {/* Stats Overview */}
      <AppointmentStats 
        stats={stats}
        loading={loading}
        userRole={UserRole.STAFF}
        variant="compact"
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
        showFilters={true}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onCreateAppointment={handleCreateAppointment}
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