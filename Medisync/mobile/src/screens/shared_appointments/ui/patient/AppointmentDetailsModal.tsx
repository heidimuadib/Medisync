import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator, Alert, Platform, ScrollView, Dimensions } from 'react-native';
import { PatientAppointment } from '../../types/appointment.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import ReasonPromptModal from '../shared/ReasonPromptModal';

interface AppointmentDetailsModalProps {
  appointment: PatientAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate?: (appointmentId: string, newStatus: string, reason?: string) => void;
  isUpdatingStatus?: string | null;
}

const maxModalHeight = Math.min(Dimensions.get('window').height * 0.95, 800);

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

  const formatDate = (date: string) => {
    const [year, month, day] = date.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'PENDING':
        return { text: 'Pending', color: '#FFA500', bgColor: '#FFF3CD' };
      case 'APPROVED':
        return { text: 'Approved', color: '#28A745', bgColor: '#D4EDDA' };
      case 'REJECTED':
        return { text: 'Rejected', color: '#DC3545', bgColor: '#F8D7DA' };
      case 'CANCELLED':
        return { text: 'Cancelled', color: '#6C757D', bgColor: '#E2E3E5' };
      case 'COMPLETED':
        return { text: 'Completed', color: '#17A2B8', bgColor: '#D1ECF1' };
      default:
        return { text: status, color: '#6C757D', bgColor: '#E2E3E5' };
    }
  };

  const statusInfo = getStatusInfo(appointment.status);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <ScrollView 
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Appointment Details</Text>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {/* Enhanced Dependent Header and Patient Info Section */}
            {(() => {
              // Patient info
              const patientDetails = appointment.patient || {};
              const rel = patientDetails.relationshipToUser || patientDetails.relationship_to_user;
              const isSelf = !rel || rel.toUpperCase() === 'SELF';
              const fullName = (
                patientDetails.first_name || patientDetails.firstName || ''
              ) + ' ' + (
                patientDetails.last_name || patientDetails.lastName || ''
              );

              // Age calculation
              function calculateAge(dob) {
                if (!dob) return null;
                const birth = new Date(dob);
                const today = new Date();
                let age = today.getFullYear() - birth.getFullYear();
                const m = today.getMonth() - birth.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
                return age >= 0 ? `${age} years old` : null;
              }
              const dob = patientDetails.date_of_birth || patientDetails.dateOfBirth;
              const age = calculateAge(dob);
              const gender = (patientDetails.gender || '').replace('_', ' ');
              const email = patientDetails.email || '';
              const phone = patientDetails.phone_number || patientDetails.phoneNumber;
              const address = patientDetails.address;
              const relationship = rel ? rel.charAt(0).toUpperCase() + rel.slice(1).toLowerCase() : undefined;
              const managedBy = patientDetails.primaryUserFirstName && patientDetails.primaryUserLastName
                ? `${patientDetails.primaryUserFirstName} ${patientDetails.primaryUserLastName}`
                : undefined;

              if (!isSelf) {
                return (
                  <View style={{ backgroundColor: '#FEF3C7', borderRadius: 8, marginBottom: 14, borderColor: '#FCD34D', borderWidth: 1, padding: 12 }}>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                      <Text style={{ fontWeight: '700', color: '#92400E', minWidth: 70 }}>👶 For:</Text>
                      <Text style={{ color: '#B45309', fontWeight: '500' }}>{fullName.trim()} ({relationship || 'Dependent'}{age ? `, ${age}` : ''})</Text>
                    </View>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                      <Text style={{ fontWeight: '700', color: '#92400E', minWidth: 70 }}>👤 Managed by:</Text>
                      <Text style={{ color: '#B45309', fontWeight: '500' }}>{managedBy || 'Primary Account Holder'}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      <View style={{ minWidth: '40%', flexDirection: 'row', marginBottom: 2 }}>
                        <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Name:</Text>
                        <Text style={{ color: '#374151', fontWeight: '500' }}>{fullName.trim()}</Text>
                      </View>
                      {gender && (
                        <View style={{ minWidth: '40%', flexDirection: 'row', marginBottom: 2 }}>
                          <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Gender:</Text>
                          <Text style={{ color: '#374151', fontWeight: '500' }}>{gender}</Text>
                        </View>
                      )}
                      {age && (
                        <View style={{ minWidth: '40%', flexDirection: 'row', marginBottom: 2 }}>
                          <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Age:</Text>
                          <Text style={{ color: '#374151', fontWeight: '500' }}>{age}</Text>
                        </View>
                      )}
                      <View style={{ minWidth: '40%', flexDirection: 'row', marginBottom: 2 }}>
                        <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Relationship:</Text>
                        <Text style={{ color: '#374151', fontWeight: '500' }}>{relationship}</Text>
                      </View>
                      {email && (
                        <View style={{ minWidth: '60%', flexDirection: 'row', marginBottom: 2 }}>
                          <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Email:</Text>
                          <Text style={{ color: '#374151', fontWeight: '500' }}>{email}</Text>
                        </View>
                      )}
                      {phone && (
                        <View style={{ minWidth: '60%', flexDirection: 'row', marginBottom: 2 }}>
                          <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Contact:</Text>
                          <Text style={{ color: '#374151', fontWeight: '500' }}>{phone}</Text>
                        </View>
                      )}
                      {address && (
                        <View style={{ minWidth: '60%', flexDirection: 'row', marginBottom: 2 }}>
                          <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Address:</Text>
                          <Text style={{ color: '#374151', fontWeight: '500' }}>{address}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              } else {
                // Self
                return (
                  <View style={{ backgroundColor: '#DBEAFE', borderRadius: 8, marginBottom: 10, borderColor: '#93C5FD', borderWidth: 1, padding: 10 }}>
                    <View style={{ flexDirection: 'row' }}>
                      <Text style={{ fontWeight: '700', color: '#1D4ED8', minWidth: 80 }}>👤 You (Primary Patient):</Text>
                      <Text style={{ color: '#1E3A8A', fontWeight: '500' }}>{fullName.trim()}</Text>
                    </View>
                    {email ? (
                      <View style={{ flexDirection: 'row' }}>
                        <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Email:</Text>
                        <Text style={{ color: '#374151', fontWeight: '500' }}>{email}</Text>
                      </View>
                    ) : null}
                    {phone ? (
                      <View style={{ flexDirection: 'row' }}>
                        <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Contact:</Text>
                        <Text style={{ color: '#374151', fontWeight: '500' }}>{phone}</Text>
                      </View>
                    ) : null}
                    {address ? (
                      <View style={{ flexDirection: 'row' }}>
                        <Text style={{ fontWeight: '600', color: '#6B7280', minWidth: 50 }}>Address:</Text>
                        <Text style={{ color: '#374151', fontWeight: '500' }}>{address}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              }
            })()}

            {/* Doctor Information */}
            <View style={styles.doctorSection}>
              <View style={styles.doctorHeader}>
                <ProfileImage
                  user={appointment.doctor}
                  size={60}
                  style={styles.doctorAvatar}
                />
                <View style={styles.doctorInfo}>
                  <Text style={styles.doctorName}>
                    Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                  </Text>
                  <Text style={styles.doctorSpecialization}>
                    {appointment.doctor.specialization}
                  </Text>
                  <Text style={styles.doctorEmail}>{appointment.doctor.email}</Text>
                </View>
              </View>
            </View>

            {/* Appointment Details */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Appointment Information</Text>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{formatDate(appointment.appointmentDate)}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Status</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                  <Text style={[styles.statusText, { color: statusInfo.color }]}>
                    {statusInfo.text}
                  </Text>
                </View>
              </View>
              
              {appointment.reasonForVisit && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reason for Visit</Text>
                  <Text style={styles.detailValue}>{appointment.reasonForVisit}</Text>
                </View>
              )}
              
              {appointment.notes && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Notes</Text>
                  <Text style={styles.detailValue}>{appointment.notes}</Text>
                </View>
              )}
              
              {appointment.status === 'CANCELLED' && appointment.notes && appointment.notes.includes('Cancelled by patient:') && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Cancellation Reason</Text>
                  <Text style={styles.detailValue}>
                    {appointment.notes.split('Cancelled by patient: ')[1] || 'No reason provided'}
                  </Text>
                </View>
              )}
            </View>

            {/* Actions */}
            {((!!appointment.canCancel) || (['APPROVED', 'PENDING', 'SCHEDULED'].includes(appointment.status))) && (
              <View style={styles.actionsSection}>
                <TouchableOpacity
                  style={[styles.cancelButton, isUpdatingStatus === appointment.id && styles.actionButtonDisabled]}
                  onPress={() => setShowCancelModal(true)}
                  disabled={isUpdatingStatus === appointment.id}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.cancelButtonText}>Cancel Appointment</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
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
            if (onStatusUpdate) {
              onStatusUpdate(appointment.id, 'CANCELLED', reason);
            }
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '95%',
    maxWidth: 600,
    maxHeight: maxModalHeight,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    minHeight: 400, // Increased minimum height
  },
  modalContent: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1F2937',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  doctorSection: {
    marginBottom: 12,
  },
  doctorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorAvatar: {
    marginRight: 15,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
  },
  doctorSpecialization: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  doctorEmail: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  detailsSection: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    color: '#1F2937',
    flex: 2,
    textAlign: 'right',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
});

export default AppointmentDetailsModal;
