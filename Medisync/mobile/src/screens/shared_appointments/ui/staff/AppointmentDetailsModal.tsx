import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator, Alert, Platform, ScrollView, Dimensions } from 'react-native';
import { StaffAppointment } from '../../types/appointment.types';
import { StaffTheme } from '../../../STAFF/shared';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import ReasonPromptModal from '../shared/ReasonPromptModal';

interface AppointmentDetailsModalProps {
  appointment: StaffAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate: (id: string, status: string, reason?: string) => void;
  isUpdatingStatus: string | null;
}

const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ 
  appointment, 
  visible, 
  onClose, 
  onStatusUpdate, 
  isUpdatingStatus
}) => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  
  if (!appointment) return null;

  const getStatusVariant = (status: string) => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'CANCELLED': return 'cancelled';
      case 'REJECTED': return 'cancelled';
      case 'SCHEDULED': return 'info';
      case 'IN_PROGRESS': return 'warning';
      case 'NO_SHOW': return 'error';
      default: return 'info';
    }
  };

  const formatDate = (date: string) => {
    const [year, month, day] = date.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const maxModalHeight = Math.min(Dimensions.get('window').height * 0.9, 600);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, {maxHeight: maxModalHeight, minHeight: undefined, width: '94%', maxWidth: 500}]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Appointment Details</Text>
            <TouchableOpacity 
              onPress={onClose} 
              style={styles.closeButton} 
              accessibilityLabel="Close details" 
              testID="close-modal-button"
              hitSlop={{top: 12, left: 12, right: 12, bottom: 12}}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={{flexGrow: 1}} contentContainerStyle={{flexGrow: 1, paddingBottom: 20}}>
            <View style={styles.modalContent}>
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
                    
                    {/* Age and Gender */}
                    {(() => {
                      const calculateAge = (dob: string | undefined): string | null => {
                        if (!dob) return null;
                        const birthDate = new Date(dob);
                        const today = new Date();
                        let age = today.getFullYear() - birthDate.getFullYear();
                        const monthDiff = today.getMonth() - birthDate.getMonth();
                        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                          age--;
                        }
                        return age >= 0 ? `${age} years old` : null;
                      };
                      
                      const age = calculateAge(appointment.patient.dateOfBirth);
                      const genderDisplay = appointment.patient.gender ? 
                        appointment.patient.gender.charAt(0).toUpperCase() + 
                        appointment.patient.gender.slice(1).toLowerCase().replace('_', ' ') : null;
                      
                      return (age || genderDisplay) && (
                        <View style={styles.patientMetaRow}>
                          {age && <Text style={styles.patientMetaText}>{age}</Text>}
                          {age && genderDisplay && <Text style={styles.patientMetaSeparator}> • </Text>}
                          {genderDisplay && <Text style={styles.patientMetaText}>{genderDisplay}</Text>}
                        </View>
                      );
                    })()}
                    
                    <Text style={styles.patientEmailModal}>
                      {appointment.patient.email}
                    </Text>
                    {appointment.patient.phoneNumber && (
                      <Text style={styles.patientPhoneModal}>
                        {appointment.patient.phoneNumber}
                      </Text>
                    )}
                    {appointment.patient.address && (
                      <Text style={styles.patientAddressModal}>
                        📍 {appointment.patient.address}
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
                {appointment.status === 'CANCELLED' && appointment.cancellationReason && (
                  <View style={styles.detailRowModal}>
                    <Text style={styles.detailIconModal}>⨉</Text>
                    <Text style={styles.detailTextModal}>Cancel Reason: {appointment.cancellationReason}</Text>
                  </View>
                )}
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>Actions</Text>
                {appointment.status === 'PENDING' && (
                  <>
                    <TouchableOpacity 
                      style={[
                        styles.actionButton, 
                        styles.approveButton,
                        isUpdatingStatus === appointment.id && styles.actionButtonDisabled
                      ]}
                      onPress={() => onStatusUpdate(appointment.id, 'APPROVED')}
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
                      onPress={() => onStatusUpdate(appointment.id, 'REJECTED')}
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
                  <View style={styles.actionButtons}>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.completeButton, isUpdatingStatus === appointment.id && styles.actionButtonDisabled]}
                      onPress={() => onStatusUpdate(appointment.id, 'COMPLETED')}
                      disabled={isUpdatingStatus === appointment.id}
                    >
                      {isUpdatingStatus === appointment.id ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.actionButtonText}>✓ Mark Complete</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejectButton, isUpdatingStatus === appointment.id && styles.actionButtonDisabled]}
                      onPress={() => setShowCancelModal(true)}
                      disabled={isUpdatingStatus === appointment.id}
                    >
                      {isUpdatingStatus === appointment.id ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.actionButtonText}>⨉ Cancel</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
      <ReasonPromptModal
        visible={showCancelModal}
        title="Cancel Appointment"
        placeholder="Reason for cancellation"
        loading={cancelLoading}
        onCancel={() => { if (!cancelLoading) setShowCancelModal(false); }}
        onSubmit={async (reason) => {
          setCancelLoading(true);
          try {
            onStatusUpdate(appointment.id, 'CANCELLED', reason);
            setShowCancelModal(false);
          } catch (err) {
            Alert.alert('Error', 'Failed to cancel appointment.');
          } finally {
            setCancelLoading(false);
          }
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  
  modalContainer: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: StaffTheme.borderRadius.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: StaffTheme.spacing.lg,
    paddingBottom: StaffTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: StaffTheme.colors.border,
  },
  
  modalTitle: {
    ...StaffTheme.typography.h5,
    color: StaffTheme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: StaffTheme.colors.accent3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  closeButtonText: {
    fontSize: 20,
    color: StaffTheme.colors.textPrimary,
    fontWeight: '600',
  },
  
  modalContent: {
    padding: StaffTheme.spacing.lg,
    paddingTop: StaffTheme.spacing.md,
  },
  
  modalSection: {
    marginBottom: StaffTheme.spacing.lg,
  },
  
  sectionTitle: {
    ...StaffTheme.typography.h6,
    color: StaffTheme.colors.textPrimary,
    marginBottom: StaffTheme.spacing.sm,
    fontSize: 16,
    fontWeight: '600',
  },
  
  patientInfoModal: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: StaffTheme.spacing.md,
  },
  
  patientAvatarModal: {
    marginRight: StaffTheme.spacing.md,
    ...StaffTheme.shadows.sm,
  },
  
  patientDetailsModal: {
    flex: 1,
  },
  
  patientNameModal: {
    ...StaffTheme.typography.h6,
    color: StaffTheme.colors.textPrimary,
    marginBottom: 4,
    fontSize: 18,
    fontWeight: '600',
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
  
  patientAddressModal: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
    marginTop: 4,
  },
  
  patientMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  
  patientMetaText: {
    fontSize: 13,
    color: StaffTheme.colors.textSecondary,
    fontWeight: '500',
  },
  
  patientMetaSeparator: {
    fontSize: 13,
    color: StaffTheme.colors.textSecondary,
    marginHorizontal: 4,
  },
  
  detailRowModal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: StaffTheme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: StaffTheme.colors.accent3,
  },
  
  detailIconModal: {
    fontSize: 16,
    marginRight: StaffTheme.spacing.sm,
    width: 20,
    textAlign: 'center',
  },
  
  detailTextModal: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textPrimary,
    flex: 1,
    fontSize: 14,
  },
  
  statusText: {
    fontWeight: '600',
  },
  
  actionButtons: {
    flexDirection: 'row',
    gap: StaffTheme.spacing.sm,
    marginTop: StaffTheme.spacing.xs,
  },
  
  actionButton: {
    flex: 1,
    paddingVertical: StaffTheme.spacing.sm,
    paddingHorizontal: StaffTheme.spacing.md,
    borderRadius: StaffTheme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...StaffTheme.shadows.sm,
  },
  
  approveButton: {
    backgroundColor: StaffTheme.colors.success,
  },
  
  rejectButton: {
    backgroundColor: StaffTheme.colors.error,
  },
  
  completeButton: {
    backgroundColor: StaffTheme.colors.primary,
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
});

export default React.memo(AppointmentDetailsModal);
