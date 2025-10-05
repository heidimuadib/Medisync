import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert } from 'react-native';
import { useStaffAppointments, StaffAppointment } from '../sharedLogic/useStaffAppointments';
import { 
  StaffTheme, 
  StaffCard, 
  StatsCard, 
  StatusBadge, 
  SectionHeader, 
  EmptyState, 
  LoadingState 
} from '../shared';

export default function StaffAppointmentScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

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
    setSelectedAppointment(appointment);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedAppointment(null);
  }, []);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string) => {
    try {
      await updateAppointmentStatus(appointmentId, newStatus);
      Alert.alert('Success', 'Appointment status updated successfully');
      handleCloseModal();
    } catch (error) {
      Alert.alert('Error', 'Failed to update appointment status');
    }
  }, [updateAppointmentStatus, handleCloseModal]);

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' | 'pending' | 'approved' | 'completed' | 'cancelled' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'CANCELLED': 
      case 'REJECTED': return 'cancelled';
      case 'COMPLETED': return 'completed';
      case 'NO_SHOW': return 'error';
      case 'RESCHEDULED': return 'info';
      default: return 'pending';
    }
  };

  const formatDate = (date: string) => {
    const appointmentDate = new Date(date);
    return appointmentDate.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <View style={styles.container}>
      {/* Stats Overview */}
      <View style={styles.statsContainer}>
        <SectionHeader 
          title="Appointment Overview" 
          subtitle="Today's appointment statistics"
        />
        <View style={styles.statsGrid}>
          <StatsCard
            icon="📅"
            title="Total"
            value={stats.total}
            subtitle="All appointments"
            color={StaffTheme.colors.primary}
          />
          <StatsCard
            icon="⏳"
            title="Pending"
            value={stats.pending}
            subtitle="Awaiting approval"
            color={StaffTheme.colors.pending}
          />
          <StatsCard
            icon="✅"
            title="Approved"
            value={stats.approved}
            subtitle="Ready to go"
            color={StaffTheme.colors.approved}
          />
          <StatsCard
            icon="🏁"
            title="Completed"
            value={stats.completed}
            subtitle="Finished today"
            color={StaffTheme.colors.completed}
          />
        </View>
      </View>

      {/* Appointments List */}
      <ScrollView 
        style={styles.listContainer}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[StaffTheme.colors.primary]}
            tintColor={StaffTheme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader 
          title="Recent Appointments" 
          subtitle={`${appointments.length} appointments found`}
          action={{
            label: 'Filter',
            onPress: () => console.log('Filter pressed')
          }}
        />

        {loading ? (
          <LoadingState message="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon="📅"
            title="No Appointments"
            subtitle="There are no appointments scheduled for today"
            action={{
              label: 'Refresh',
              onPress: handleRefresh
            }}
          />
        ) : (
          appointments.map((appointment) => (
            <StaffCard
              key={appointment.id}
              onPress={() => handleAppointmentPress(appointment)}
              style={styles.appointmentCard}
              variant="elevated"
            >
              <View style={styles.appointmentHeader}>
                <View style={styles.patientInfo}>
                  <View style={styles.patientAvatar}>
                    <Text style={styles.patientAvatarText}>
                      {appointment.patient.firstName[0]}{appointment.patient.lastName[0]}
                    </Text>
                  </View>
                  <View style={styles.patientDetails}>
                    <Text style={styles.patientName}>
                      {appointment.patient.firstName} {appointment.patient.lastName}
                    </Text>
                    <Text style={styles.doctorName}>
                      Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                    </Text>
                  </View>
                </View>
                <StatusBadge 
                  status={appointment.status} 
                  variant={getStatusVariant(appointment.status)}
                />
              </View>

              <View style={styles.appointmentDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>📅</Text>
                  <Text style={styles.detailText}>
                    {formatDate(appointment.appointmentDate)}
                  </Text>
                  <Text style={styles.detailIcon}>🏥</Text>
                  <Text style={styles.detailText}>
                    {appointment.doctor.specialization}
                  </Text>
                </View>

                {appointment.reasonForVisit && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailIcon}>📝</Text>
                    <Text style={styles.detailText} numberOfLines={2}>
                      {appointment.reasonForVisit}
                    </Text>
                  </View>
                )}
              </View>
            </StaffCard>
          ))
        )}
      </ScrollView>

      {/* Appointment Details Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {selectedAppointment && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Appointment Details</Text>
                  <TouchableOpacity onPress={handleCloseModal} style={styles.closeButton}>
                    <Text style={styles.closeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
                
                <ScrollView style={styles.modalContent}>
                  <View style={styles.modalSection}>
                    <Text style={styles.sectionTitle}>Patient Information</Text>
                    <View style={styles.patientInfoModal}>
                      <View style={styles.patientAvatarModal}>
                        <Text style={styles.patientAvatarTextModal}>
                          {selectedAppointment.patient.firstName[0]}{selectedAppointment.patient.lastName[0]}
                        </Text>
                      </View>
                      <View style={styles.patientDetailsModal}>
                        <Text style={styles.patientNameModal}>
                          {selectedAppointment.patient.firstName} {selectedAppointment.patient.lastName}
                        </Text>
                        <Text style={styles.patientEmailModal}>
                          {selectedAppointment.patient.email}
                        </Text>
                        {selectedAppointment.patient.phoneNumber && (
                          <Text style={styles.patientPhoneModal}>
                            {selectedAppointment.patient.phoneNumber}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.sectionTitle}>Appointment Details</Text>
                    <View style={styles.detailRowModal}>
                      <Text style={styles.detailIconModal}>📅</Text>
                      <Text style={styles.detailTextModal}>
                        {formatDate(selectedAppointment.appointmentDate)}
                      </Text>
                    </View>
                    <View style={styles.detailRowModal}>
                      <Text style={styles.detailIconModal}>🕐</Text>
                      <Text style={styles.detailTextModal}>
                        {selectedAppointment.appointmentTime}
                      </Text>
                    </View>
                    <View style={styles.detailRowModal}>
                      <Text style={styles.detailIconModal}>👨‍⚕️</Text>
                      <Text style={styles.detailTextModal}>
                        Dr. {selectedAppointment.doctor.firstName} {selectedAppointment.doctor.lastName}
                      </Text>
                    </View>
                    <View style={styles.detailRowModal}>
                      <Text style={styles.detailIconModal}>🏥</Text>
                      <Text style={styles.detailTextModal}>
                        {selectedAppointment.doctor.specialization}
                      </Text>
                    </View>
                    <View style={styles.detailRowModal}>
                      <Text style={styles.detailIconModal}>📊</Text>
                      <Text style={styles.detailTextModal}>
                        Status: <Text style={[styles.statusText, { color: StaffTheme.colors[getStatusVariant(selectedAppointment.status)] }]}>
                          {selectedAppointment.status}
                        </Text>
                      </Text>
                    </View>
                    {selectedAppointment.reasonForVisit && (
                      <View style={styles.detailRowModal}>
                        <Text style={styles.detailIconModal}>📝</Text>
                        <Text style={styles.detailTextModal}>
                          {selectedAppointment.reasonForVisit}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.sectionTitle}>Actions</Text>
                    <View style={styles.actionButtons}>
                      {selectedAppointment.status === 'PENDING' && (
                        <>
                          <TouchableOpacity 
                            style={[styles.actionButton, styles.approveButton]}
                            onPress={() => handleStatusUpdate(selectedAppointment.id, 'APPROVED')}
                          >
                            <Text style={styles.actionButtonText}>✓ Approve</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[styles.actionButton, styles.rejectButton]}
                            onPress={() => handleStatusUpdate(selectedAppointment.id, 'REJECTED')}
                          >
                            <Text style={styles.actionButtonText}>✗ Reject</Text>
                          </TouchableOpacity>
                        </>
                      )}
                      {selectedAppointment.status === 'APPROVED' && (
                        <TouchableOpacity 
                          style={[styles.actionButton, styles.completeButton]}
                          onPress={() => handleStatusUpdate(selectedAppointment.id, 'COMPLETED')}
                        >
                          <Text style={styles.actionButtonText}>✓ Mark Complete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  statsContainer: {
    paddingTop: StaffTheme.spacing.lg,
  },
  
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: StaffTheme.spacing.lg,
    gap: StaffTheme.spacing.md,
  },
  
  listContainer: {
    flex: 1,
  },
  
  listContent: {
    paddingBottom: StaffTheme.spacing.xl,
  },
  
  appointmentCard: {
    marginHorizontal: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.lg,
  },
  
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: StaffTheme.spacing.md,
  },
  
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  
  patientAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: StaffTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: StaffTheme.spacing.md,
    ...StaffTheme.shadows.sm,
  },
  
  patientAvatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  
  patientDetails: {
    flex: 1,
  },
  
  patientName: {
    ...StaffTheme.typography.h6,
    fontSize: 18,
    marginBottom: 4,
    color: StaffTheme.colors.textPrimary,
  },
  
  doctorName: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
    fontSize: 14,
  },
  
  appointmentDetails: {
    gap: StaffTheme.spacing.sm,
  },
  
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: StaffTheme.spacing.xs,
  },
  
  detailIcon: {
    fontSize: 18,
    marginRight: StaffTheme.spacing.md,
    width: 24,
    textAlign: 'center',
  },
  
  detailText: {
    ...StaffTheme.typography.bodySmall,
    flex: 1,
    color: StaffTheme.colors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  
  modalContainer: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderTopLeftRadius: StaffTheme.borderRadius.xl,
    borderTopRightRadius: StaffTheme.borderRadius.xl,
    maxHeight: '80%',
    ...StaffTheme.shadows.xl,
  },
  
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: StaffTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: StaffTheme.colors.border,
  },
  
  modalTitle: {
    ...StaffTheme.typography.h4,
    color: StaffTheme.colors.textPrimary,
  },
  
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: StaffTheme.colors.accent3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  closeButtonText: {
    fontSize: 18,
    color: StaffTheme.colors.textSecondary,
    fontWeight: '600',
  },
  
  modalContent: {
    padding: StaffTheme.spacing.lg,
  },
  
  modalSection: {
    marginBottom: StaffTheme.spacing.xl,
  },
  
  sectionTitle: {
    ...StaffTheme.typography.h6,
    color: StaffTheme.colors.textPrimary,
    marginBottom: StaffTheme.spacing.md,
  },
  
  patientInfoModal: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  patientAvatarModal: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: StaffTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: StaffTheme.spacing.lg,
    ...StaffTheme.shadows.sm,
  },
  
  patientAvatarTextModal: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  
  patientDetailsModal: {
    flex: 1,
  },
  
  patientNameModal: {
    ...StaffTheme.typography.h5,
    color: StaffTheme.colors.textPrimary,
    marginBottom: 4,
  },
  
  patientEmailModal: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
    marginBottom: 2,
  },
  
  patientPhoneModal: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
  },
  
  detailRowModal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: StaffTheme.spacing.sm,
  },
  
  detailIconModal: {
    fontSize: 20,
    marginRight: StaffTheme.spacing.md,
    width: 28,
    textAlign: 'center',
  },
  
  detailTextModal: {
    ...StaffTheme.typography.body,
    flex: 1,
    color: StaffTheme.colors.textPrimary,
  },
  
  statusText: {
    fontWeight: '600',
  },
  
  actionButtons: {
    flexDirection: 'row',
    gap: StaffTheme.spacing.md,
  },
  
  actionButton: {
    flex: 1,
    paddingVertical: StaffTheme.spacing.md,
    paddingHorizontal: StaffTheme.spacing.lg,
    borderRadius: StaffTheme.borderRadius.lg,
    alignItems: 'center',
    ...StaffTheme.shadows.sm,
  },
  
  approveButton: {
    backgroundColor: StaffTheme.colors.approved,
  },
  
  rejectButton: {
    backgroundColor: StaffTheme.colors.cancelled,
  },
  
  completeButton: {
    backgroundColor: StaffTheme.colors.completed,
  },
  
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});