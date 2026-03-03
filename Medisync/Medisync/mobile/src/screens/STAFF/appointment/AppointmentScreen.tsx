import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Platform, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStaffAppointments } from '../../shared_appointments/hooks/useAppointments';
import { useAppointmentActions } from '../../shared_appointments/hooks/useAppointmentActions';
import { useAppointmentSocket } from '../../shared_appointments/hooks/useAppointmentSocket';
import { StaffAppointment, UserRole, AppointmentFilters, AppointmentStatus } from '../../shared_appointments/types/appointment.types';
import { AppointmentList, AppointmentStats } from '../../shared_appointments/ui/shared';
import { AppointmentDetailsModal } from '../../shared_appointments/ui/staff';
import { StaffTheme } from '../shared';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import ReasonPromptModal from '../../shared_appointments/ui/shared/ReasonPromptModal';
import { PatientInfoStepper } from '../../sharedqueueingandappointment';


export default function StaffAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const { connectSocket, isConnected, socket } = useSocket();
  const { user } = useAuth();
  const { showToast } = useToast();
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
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [pendingRejectId, setPendingRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectLoading, setRejectLoading] = useState(false);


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

  // Real-time socket updates are handled by useAppointmentSocket hook

  // Load overall stats on mount
  React.useEffect(() => {
    loadOverallStats();
  }, [loadOverallStats]);

  const { updateStatus, approveAppointment, rejectAppointment } = useAppointmentActions(UserRole.STAFF);

  // Enable real-time socket updates for staff appointments
  useAppointmentSocket(loadOverallStats);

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

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string, reason?: string) => {
    console.log('🔵 handleStatusUpdate triggered:', { appointmentId, newStatus, reason });
    setIsUpdatingStatus(appointmentId);
    try {
      if (newStatus === 'APPROVED') {
        await approveAppointment(appointmentId);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      } else if (newStatus === 'REJECTED') {
        setModalVisible(false); // Hide the details modal so the reason prompt is visible in front
        setPendingRejectId(appointmentId);
        setShowRejectModal(true);
        setIsUpdatingStatus(null);
        return;
      } else if (newStatus === 'CANCELLED') {
        if (!reason || !reason.trim()) {
          setIsUpdatingStatus(null);
          Alert.alert('Error', 'Cancellation reason is required.');
          return;
        }
        if (!appointmentService.cancelStaffAppointment) throw new Error('No cancelStaffAppointment method');
        await appointmentService.cancelStaffAppointment(appointmentId, reason);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      } else {
        await updateStatus(appointmentId, newStatus as any);
        await Promise.all([
          refreshAppointments(),
          loadOverallStats()
        ]);
        handleCloseModal();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update appointment status');
    } finally {
      setIsUpdatingStatus(null);
    }
  }, [approveAppointment, rejectAppointment, updateStatus, handleCloseModal, refreshAppointments, loadOverallStats]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    setSelectedAppointment(appointment);
    setModalVisible(true);
  }, []);

  const handleFiltersChange = useCallback((newFilters: AppointmentFilters) => {
    setFilters(newFilters);
  }, []);

  const handleCreateAppointment = () => {
    setCreateModalVisible(true);
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS !== 'web' ? Math.max(insets.top, 8) : 0 }]}>
      {/* ── Header & Stats Wrapper ── */}
      <View style={styles.headerStatsContainer}>
        {/* ── Header ── */}
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>Appointment Management</Text>
            <Text style={styles.pageSubtitle}>Monitor and manage upcoming consultations</Text>
          </View>
        </View>

        {/* Stats Overview */}
        <AppointmentStats
          stats={overallStats || stats}
          loading={loading}
          userRole={UserRole.STAFF}
          variant="compact"
        />
      </View>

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

      {/* Create Flow - Full Screen (like patient side, no modal) */}
      <PatientInfoStepper
        mode="appointment"
        visible={createModalVisible}
        onSuccess={() => {
          handleRefresh();
          setCreateModalVisible(false);
        }}
        onClose={() => setCreateModalVisible(false)}
      />

      <ReasonPromptModal
        visible={showRejectModal}
        title="Reject Appointment"
        description="Are you sure you want to reject this appointment?"
        placeholder="Reason (optional)"
        confirmLabel="Reject"
        loading={rejectLoading}
        onCancel={() => {
          setShowRejectModal(false);
          setRejectReason('');
          setPendingRejectId(null);
        }}
        onSubmit={async (reason) => {
          if (!pendingRejectId) return;
          setRejectLoading(true);
          try {
            await rejectAppointment(pendingRejectId, reason || 'Rejected by staff');
            setShowRejectModal(false);
            setRejectReason('');
            setPendingRejectId(null);
            await Promise.all([
              refreshAppointments(),
              loadOverallStats()
            ]);
            handleCloseModal();
          } catch (err) {
            Alert.alert('Error', 'Failed to reject appointment.');
          } finally {
            setRejectLoading(false);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },

  /* Header & Stats Container */
  headerStatsContainer: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    paddingTop: 10,
    paddingBottom: 8,
  },

  /* Header */
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: StaffTheme.colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 0,
  },
  pageSubtitle: {
    fontSize: 11,
    color: StaffTheme.colors.textSecondary,
    fontWeight: '500',
  },

  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
});