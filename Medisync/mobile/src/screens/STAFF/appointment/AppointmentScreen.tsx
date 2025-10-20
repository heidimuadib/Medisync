import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Platform, Modal, TextInput, ScrollView } from 'react-native';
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
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { BookingFlow } from '../../shared_appointments/ui/patient/BookingFlow';
import { getApiUrl } from '../../../utils/networkConfig';
import ReasonPromptModal from '../../shared_appointments/ui/shared/ReasonPromptModal';


export default function StaffAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const { connectSocket, isConnected, socket } = useSocket();
  const { user } = useAuth();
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
  const [createStep, setCreateStep] = useState<'email' | 'stepper'>('email');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientFirstName, setPatientFirstName] = useState('');
  const [patientLastName, setPatientLastName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [enterStep, setEnterStep] = useState<'email' | 'info'>('email');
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

  // Modern modal open handler
  const handleCreateAppointment = () => {
    setCreateStep('email');
    setPatientEmail('');
    setPatientFirstName('');
    setPatientLastName('');
    setPatientPhone('');
    setPatientAddress('');
    setEmailSuggestions([]);
    setCreateModalVisible(true);
  };

  // Email lookup autocomplete (pseudo, replace with actual API call)
  const handleEmailInput = (email: string) => {
    setPatientEmail(email);
    setIsCheckingEmail(true);
    // TODO: actual debounce + API call
    setTimeout(() => {
      // Example mock: if includes @existing.com, pretend found
      if (email.endsWith('@existing.com')) {
        setEmailSuggestions([email]);
        setEmailExists(true);
        setPatientFirstName('Existing');
        setPatientLastName('User');
        setPatientPhone('1234567890');
      } else {
        setEmailSuggestions([]);
        setEmailExists(false);
        setPatientFirstName('');
        setPatientLastName('');
        setPatientPhone('');
      }
      setIsCheckingEmail(false);
    }, 200);
  };

  // Next step to launch the stepper
  const handleNextToStepper = () => {
    if (!patientEmail) return;
    setCreateStep('stepper');
  };

  const handleCheckEmailAndAdvance = async () => {
    setIsCheckingEmail(true);
    try {
      const url = getApiUrl(`/patient/check-email?email=${encodeURIComponent(patientEmail)}`);
      const resp = await fetch(url);
      const data = await resp.json();

      if (data.exists) {
        setEmailExists(true);
        setPatientFirstName(data.patient?.first_name || '');
        setPatientLastName(data.patient?.last_name || '');
        setPatientPhone(data.patient?.phone || '');
        setPatientAddress(data.patient?.address || '');
        setIsCheckingEmail(false);
        setCreateStep('stepper');
      } else {
        setEmailExists(false);
        setIsCheckingEmail(false);
        setEnterStep('info');
      }
    } catch (err) {
      setIsCheckingEmail(false);
      Alert.alert('Error', 'Network or server error checking email.');
    }
  };

  // Reset enterStep when closing or opening modal
  React.useEffect(() => {
    if (!createModalVisible) {
      setEnterStep('email');
    }
  }, [createModalVisible]);

  const canEditPatientFields = !!patientEmail && !isCheckingEmail && !emailExists;

  React.useEffect(() => {
    // As soon as email is entered+checked and exists, immediately advance
    if (!isCheckingEmail && patientEmail && emailExists && createStep === 'email') {
      handleNextToStepper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckingEmail, patientEmail, emailExists, createStep]);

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
      {/* Modern Create Appointment Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={createModalVisible}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.createModalOverlay}>
          <View style={styles.createModalContent}>
            {createStep === 'email' && (
              <ScrollView>
                <Text style={styles.createModalTitle}>Add Appointment - Patient Info</Text>
                {enterStep === 'email' && (
                  <>
                    <TextInput
                      placeholder="Patient Email"
                      value={patientEmail}
                      onChangeText={setPatientEmail}
                      style={styles.createModalInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      editable={!isCheckingEmail}
                    />
                    <TouchableOpacity
                      style={styles.createModalButton}
                      disabled={!patientEmail || isCheckingEmail}
                      onPress={handleCheckEmailAndAdvance}
                    >
                      <Text style={styles.createModalButtonText}>Next</Text>
                    </TouchableOpacity>
                  </>
                )}
                {isCheckingEmail && (
                  <Text style={styles.suggestText}>Checking email…</Text>
                )}
                {enterStep === 'info' && !isCheckingEmail && (
                  <>
                    <TextInput
                      placeholder="First Name"
                      value={patientFirstName}
                      onChangeText={setPatientFirstName}
                      style={styles.createModalInput}
                      editable={true}
                    />
                    <TextInput
                      placeholder="Last Name"
                      value={patientLastName}
                      onChangeText={setPatientLastName}
                      style={styles.createModalInput}
                      editable={true}
                    />
                    <TextInput
                      placeholder="Phone Number (optional)"
                      value={patientPhone}
                      onChangeText={setPatientPhone}
                      style={styles.createModalInput}
                      keyboardType="phone-pad"
                      editable={true}
                    />
                    <TextInput
                      placeholder="Address (optional)"
                      value={patientAddress}
                      onChangeText={setPatientAddress}
                      style={styles.createModalInput}
                      editable={true}
                    />
                    <TouchableOpacity
                      style={styles.createModalButton}
                      disabled={!patientFirstName || !patientLastName}
                      onPress={() => setCreateStep('stepper')}
                    >
                      <Text style={styles.createModalButtonText}>Next</Text>
                    </TouchableOpacity>
                  </>
                )}
                <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={styles.cancelBtn}><Text style={{ color: '#6B7280', textAlign: 'center', fontSize: 14 }}>Cancel</Text></TouchableOpacity>
              </ScrollView>
            )}
            {createStep === 'stepper' && (
              <BookingFlow
                key={patientEmail}
                initialPatientInfo={{
                  email: patientEmail,
                  firstName: patientFirstName,
                  lastName: patientLastName,
                  phone: patientPhone || undefined,
                  address: patientAddress || undefined,
                }}
                onSuccess={() => {
                  setCreateModalVisible(false);
                  setTimeout(() => {
                    refreshAppointments();
                    loadOverallStats();
                  }, 400);
                }}
                mode="staff"
              />
            )}
          </View>
        </View>
      </Modal>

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
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
  createModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  createModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    width: 520,
    maxWidth: '98%',
    minWidth: 320,
    minHeight: 320,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 24,
  },
  createModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
  },
  createModalInput: {
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#FAFAFA',
  },
  suggestText: {
    color: '#2563EB',
    fontSize: 14,
    marginBottom: 10,
    marginLeft: 6,
  },
  createModalButton: {
    marginTop: 6,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  createModalButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  cancelBtn: {
    marginTop: 10,
    padding: 8,
    alignItems: 'center',
  },
});