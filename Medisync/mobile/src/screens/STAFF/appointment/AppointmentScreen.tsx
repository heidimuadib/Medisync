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
import { appointmentService } from '../../shared_appointments/services/appointment.service';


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
    refreshAppointments,
    setFilters: setStaffFilters
  } = useStaffAppointments(filters, {}); // remove autoRefresh and refreshInterval

  // Separate overall stats (ignore status filter)
  const [overallStats, setOverallStats] = useState(stats);
  const loadOverallStats = useCallback(async () => {
    try {
      const resp = await appointmentService.getStaffAppointments({
        // copy date filters but ignore status for overall stats
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      }, 1, 1);
      if (resp?.stats) setOverallStats(resp.stats);
    } catch (_) {
      // ignore
    }
  }, [filters.dateFrom, filters.dateTo]);

  // Direct socket event listeners to force refresh in real-time
  React.useEffect(() => {
    if (!socket || !isConnected) return;
    const handler = () => {
      refreshAppointments();
      loadOverallStats();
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
  }, [socket, isConnected, refreshAppointments, loadOverallStats]);

  // Load overall stats on mount
  React.useEffect(() => {
    loadOverallStats();
  }, [loadOverallStats]);

  const { updateStatus, approveAppointment, rejectAppointment } = useAppointmentActions(UserRole.STAFF);
  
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
    const [year, month, day] = dateString.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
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
      if (newStatus === 'APPROVED') {
        if (selectedAppointment) {
          setSelectedAppointment(prev => prev ? { ...prev, status: newStatus as any } : null);
        }
        await approveAppointment(appointmentId);
        setTimeout(() => { handleCloseModal(); }, 300);
      } else if (newStatus === 'REJECTED') {
        // Prompt for rejection reason then call reject
        const doReject = async (reason?: string) => {
          if (!reason || !reason.trim()) {
            Alert.alert('Error', 'Reason is required for rejection');
            return;
          }
          await rejectAppointment(appointmentId, reason.trim());
          setTimeout(() => { handleCloseModal(); }, 300);
        };
        // iOS Alert.prompt; for other platforms, provide minimal fallback
        // @ts-ignore
        if (Alert.prompt) {
          // @ts-ignore
          Alert.prompt(
            'Reject Appointment',
            'Enter reason for rejection:',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reject', style: 'destructive', onPress: (text?: string) => { doReject(text); } }
            ],
            'plain-text'
          );
        } else {
          Alert.alert(
            'Reject Appointment',
            'Rejection reason is required.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reject', style: 'destructive', onPress: async () => { await doReject('Rejected by staff'); } }
            ]
          );
        }
      } else {
        // Fallback for other statuses
        if (selectedAppointment) {
          setSelectedAppointment(prev => prev ? { ...prev, status: newStatus as any } : null);
        }
        await updateStatus(appointmentId, newStatus as any);
        setTimeout(() => { handleCloseModal(); }, 300);
      }
    } catch (error) {
      if (selectedAppointment) {
        setSelectedAppointment(prev => prev ? { ...prev, status: selectedAppointment.status } : null);
      }
      Alert.alert('Error', 'Failed to update appointment status');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [approveAppointment, rejectAppointment, updateStatus, handleCloseModal, selectedAppointment]);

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
        stats={overallStats || stats}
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