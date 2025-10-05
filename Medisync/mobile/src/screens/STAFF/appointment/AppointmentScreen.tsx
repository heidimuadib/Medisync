import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert, ActivityIndicator, FlatList, Animated } from 'react-native';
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
import { ProfileImage } from '../../sharedprofile/component/sharedcomponents/ProfileImage';

// Memoized appointment item component for better performance
const AppointmentItem = React.memo(({ 
  appointment, 
  onPress, 
  getStatusVariant, 
  formatDate 
}: {
  appointment: StaffAppointment;
  onPress: (appointment: StaffAppointment) => void;
  getStatusVariant: (status: string) => any;
  formatDate: (date: string) => string;
}) => (
  <StaffCard
    onPress={() => onPress(appointment)}
    style={styles.appointmentCard}
    variant="elevated"
  >
    <View style={styles.appointmentHeader}>
      <View style={styles.patientInfo}>
        <ProfileImage
          user={appointment.patient}
          size={52}
          backgroundColor={StaffTheme.colors.primary}
          textColor="#FFFFFF"
          showBorder={false}
          style={styles.patientAvatar}
        />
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
));

export default function StaffAppointmentScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<StaffAppointment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<string | null>(null);
  const [modalContent, setModalContent] = useState<React.ReactNode>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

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
      await refreshAppointments(true); // Force refresh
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
    // Fast fade out animation
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setSelectedAppointment(null);
      setModalContent(null);
    });
  }, [fadeAnim]);

  const handleStatusUpdate = useCallback(async (appointmentId: string, newStatus: string) => {
    setIsUpdatingStatus(appointmentId);
    
    try {
      // Optimistic update - update UI immediately
      if (selectedAppointment) {
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus as any } : null);
      }
      
      await updateAppointmentStatus(appointmentId, newStatus);
      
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
  }, [updateAppointmentStatus, handleCloseModal, selectedAppointment]);

  const handleAppointmentPress = useCallback((appointment: StaffAppointment) => {
    setSelectedAppointment(appointment);
    
    // Pre-render modal content immediately
    const content = (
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
              <ProfileImage
                user={appointment.patient}
                size={60}
                backgroundColor={StaffTheme.colors.primary}
                textColor="#FFFFFF"
                showBorder={false}
                style={styles.patientAvatarModal}
              />
              <View style={styles.patientDetailsModal}>
                <Text style={styles.patientNameModal}>
                  {appointment.patient.firstName} {appointment.patient.lastName}
                </Text>
                <Text style={styles.patientEmailModal}>
                  {appointment.patient.email}
                </Text>
                {appointment.patient.phoneNumber && (
                  <Text style={styles.patientPhoneModal}>
                    {appointment.patient.phoneNumber}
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
                {formatDate(appointment.appointmentDate)}
              </Text>
            </View>
            <View style={styles.detailRowModal}>
              <Text style={styles.detailIconModal}>👨‍⚕️</Text>
              <Text style={styles.detailTextModal}>
                Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
              </Text>
            </View>
            <View style={styles.detailRowModal}>
              <Text style={styles.detailIconModal}>🏥</Text>
              <Text style={styles.detailTextModal}>
                {appointment.doctor.specialization}
              </Text>
            </View>
            <View style={styles.detailRowModal}>
              <Text style={styles.detailIconModal}>📊</Text>
              <Text style={styles.detailTextModal}>
                Status: <Text style={[styles.statusText, { color: StaffTheme.colors[getStatusVariant(appointment.status)] }]}>
                  {appointment.status}
                </Text>
              </Text>
            </View>
            {appointment.reasonForVisit && (
              <View style={styles.detailRowModal}>
                <Text style={styles.detailIconModal}>📝</Text>
                <Text style={styles.detailTextModal}>
                  {appointment.reasonForVisit}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.sectionTitle}>Actions</Text>
            <View style={styles.actionButtons}>
              {appointment.status === 'PENDING' && (
                <>
                  <TouchableOpacity 
                    style={[
                      styles.actionButton, 
                      styles.approveButton,
                      isUpdatingStatus === appointment.id && styles.actionButtonDisabled
                    ]}
                    onPress={() => handleStatusUpdate(appointment.id, 'APPROVED')}
                    disabled={isUpdatingStatus === appointment.id}
                  >
                    {isUpdatingStatus === appointment.id ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.actionButtonText}>✓ Approve</Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[
                      styles.actionButton, 
                      styles.rejectButton,
                      isUpdatingStatus === appointment.id && styles.actionButtonDisabled
                    ]}
                    onPress={() => handleStatusUpdate(appointment.id, 'REJECTED')}
                    disabled={isUpdatingStatus === appointment.id}
                  >
                    {isUpdatingStatus === appointment.id ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.actionButtonText}>✗ Reject</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
              {appointment.status === 'APPROVED' && (
                <TouchableOpacity 
                  style={[
                    styles.actionButton, 
                    styles.completeButton,
                    isUpdatingStatus === appointment.id && styles.actionButtonDisabled
                  ]}
                  onPress={() => handleStatusUpdate(appointment.id, 'COMPLETED')}
                  disabled={isUpdatingStatus === appointment.id}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.actionButtonText}>✓ Mark Complete</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </ScrollView>
      </>
    );
    
    setModalContent(content);
    setModalVisible(true);
    
    // Fast fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [handleCloseModal, handleStatusUpdate, getStatusVariant, formatDate, isUpdatingStatus]);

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
      <FlatList
        data={appointments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <AppointmentItem
            appointment={item}
            onPress={handleAppointmentPress}
            getStatusVariant={getStatusVariant}
            formatDate={formatDate}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[StaffTheme.colors.primary]}
            tintColor={StaffTheme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <SectionHeader 
            title="Recent Appointments" 
            subtitle={`${appointments.length} appointments found`}
            action={{
              label: 'Filter',
              onPress: () => console.log('Filter pressed')
            }}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={styles.skeletonCard}>
                  <View style={styles.skeletonAvatar} />
                  <View style={styles.skeletonContent}>
                    <View style={styles.skeletonLine} />
                    <View style={[styles.skeletonLine, { width: '70%' }]} />
                    <View style={[styles.skeletonLine, { width: '50%' }]} />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              icon="📅"
              title="No Appointments"
              subtitle="There are no appointments scheduled for today"
              action={{
                label: 'Refresh',
                onPress: handleRefresh
              }}
            />
          )
        }
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        windowSize={10}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => ({
          length: 120, // Approximate item height
          offset: 120 * index,
          index,
        })}
      />

      {/* Appointment Details Modal */}
      <Modal
        visible={modalVisible}
        animationType="none"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <Animated.View style={[styles.modalContainer, { opacity: fadeAnim }]}>
            {modalContent}
          </Animated.View>
        </Animated.View>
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
    marginRight: StaffTheme.spacing.md,
    ...StaffTheme.shadows.sm,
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
    transform: [{ translateY: 0 }],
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
    marginRight: StaffTheme.spacing.lg,
    ...StaffTheme.shadows.sm,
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

  actionButtonDisabled: {
    opacity: 0.6,
  },

  // Skeleton Loading Styles
  skeletonContainer: {
    paddingHorizontal: StaffTheme.spacing.lg,
  },

  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: StaffTheme.borderRadius.xl,
    padding: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.md,
    ...StaffTheme.shadows.md,
  },

  skeletonAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: StaffTheme.colors.accent3,
    marginRight: StaffTheme.spacing.md,
  },

  skeletonContent: {
    flex: 1,
    gap: StaffTheme.spacing.sm,
  },

  skeletonLine: {
    height: 12,
    backgroundColor: StaffTheme.colors.accent3,
    borderRadius: 6,
    width: '100%',
  },
});