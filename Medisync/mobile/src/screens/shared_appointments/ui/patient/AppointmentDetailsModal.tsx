import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  Platform, 
  ScrollView, 
  Dimensions 
} from 'react-native';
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

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const maxModalHeight = Math.min(screenHeight * 0.85, 800);

const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ 
  appointment, 
  visible, 
  onClose, 
  onStatusUpdate,
  isUpdatingStatus
}) => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  
  const formatDate = useMemo(() => (date: string) => {
    const [year, month, day] = date.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  const getStatusInfo = useMemo(() => (status: string) => {
    const statusConfig = {
      'PENDING': { text: 'Pending Review', color: '#F59E0B', bgColor: '#FFFBEB', icon: '⏳' },
      'APPROVED': { text: 'Confirmed', color: '#10B981', bgColor: '#ECFDF5', icon: '✅' },
      'REJECTED': { text: 'Declined', color: '#EF4444', bgColor: '#FEF2F2', icon: '❌' },
      'CANCELLED': { text: 'Cancelled', color: '#6B7280', bgColor: '#F3F4F6', icon: '🗑️' },
      'COMPLETED': { text: 'Completed', color: '#6366F1', bgColor: '#EEF2FF', icon: '📋' },
    };
    return statusConfig[status as keyof typeof statusConfig] || { text: status, color: '#6B7280', bgColor: '#F3F4F6', icon: '❓' };
  }, []);

  const patientInfo = useMemo(() => {
    if (!appointment?.patient) return null;
    
    const patientDetails = appointment.patient;
    const relationship = patientDetails.relationship_to_user;
    const isSelf = !relationship || relationship.toUpperCase() === 'SELF';
    
    const firstName = patientDetails.first_name || '';
    const lastName = patientDetails.last_name || '';
    const fullName = `${firstName} ${lastName}`.trim();
    
    const calculateAge = (dob: string) => {
      if (!dob) return null;
      const birth = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
      return age >= 0 ? `${age} years` : null;
    };

    const dob = patientDetails.date_of_birth || '';
    const age = calculateAge(dob);
    const gender = (patientDetails.gender || '').replace('_', ' ');
    const email = '';
    const phone = '';
    const address = patientDetails.address;
    
    const formattedRelationship = relationship 
      ? relationship.charAt(0).toUpperCase() + relationship.slice(1).toLowerCase()
      : 'Self';

    const managedBy = patientDetails.primaryUserFirstName && patientDetails.primaryUserLastName
      ? `${patientDetails.primaryUserFirstName} ${patientDetails.primaryUserLastName}`
      : undefined;

    return {
      isSelf,
      fullName,
      age,
      gender,
      email,
      phone,
      address,
      relationship: formattedRelationship,
      managedBy
    };
  }, [appointment]);

  if (!appointment) return null;

  const statusInfo = getStatusInfo(appointment.status);
  const canCancel = appointment.canCancel || ['APPROVED', 'PENDING', 'SCHEDULED'].includes(appointment.status);

  const handleCancelAppointment = async (reason: string) => {
    setCancelLoading(true);
    try {
      if (onStatusUpdate) {
        await onStatusUpdate(appointment.id, 'CANCELLED', reason);
      }
      setShowCancelModal(false);
    } catch (err) {
      Alert.alert('Cancellation Failed', 'Unable to cancel appointment. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>Appointment Details</Text>
              <Text style={styles.headerSubtitle}>Review appointment information</Text>
            </View>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Status Banner */}
            <View style={[styles.statusBanner, { backgroundColor: statusInfo.bgColor }]}>
              <Text style={styles.statusIcon}>{statusInfo.icon}</Text>
              <View style={styles.statusContent}>
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {statusInfo.text}
                </Text>
                <Text style={styles.statusDescription}>
                  Appointment is currently {statusInfo.text.toLowerCase()}
                </Text>
              </View>
            </View>

            {/* Patient Information */}
            {patientInfo && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleContainer}>
                    <Text style={styles.sectionIcon}>👤</Text>
                    <Text style={styles.sectionTitle}>Patient Information</Text>
                  </View>
                  <View style={[
                    styles.patientTypeBadge, 
                    { backgroundColor: patientInfo.isSelf ? '#FFFFFF' : '#FEF3C7' }
                  ]}>
                    <Text style={[
                      styles.patientTypeText,
                      { color: patientInfo.isSelf ? '#0369A1' : '#92400E' }
                    ]}>
                      {patientInfo.isSelf ? 'Primary Patient' : 'Dependent'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.patientCard}>
                  {/* Patient Header with Avatar */}
                  <View style={styles.patientHeader}>
                    <View style={styles.patientAvatarContainer}>
                      <View style={[
                        styles.patientAvatar,
                        { backgroundColor: patientInfo.isSelf ? '#3B82F6' : '#F59E0B' }
                      ]}>
                        <Text style={styles.patientAvatarText}>
                          {patientInfo.fullName.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </Text>
                      </View>
                      <View style={[
                        styles.patientStatusDot,
                        { backgroundColor: patientInfo.isSelf ? '#10B981' : '#F59E0B' }
                      ]} />
                    </View>
                    <View style={styles.patientMainInfo}>
                      <Text style={styles.patientName}>{patientInfo.fullName}</Text>
                      <View style={styles.patientMeta}>
                        {patientInfo.age && (
                          <View style={styles.metaItem}>
                            <Text style={styles.metaIcon}>🎂</Text>
                            <Text style={styles.patientMetaText}>{patientInfo.age}</Text>
                          </View>
                        )}
                        {patientInfo.gender && (
                          <View style={styles.metaItem}>
                            <Text style={styles.metaIcon}>⚥</Text>
                            <Text style={styles.patientMetaText}>{patientInfo.gender}</Text>
                          </View>
                        )}
                        {!patientInfo.isSelf && (
                          <View style={styles.metaItem}>
                            <Text style={styles.metaIcon}>👨‍👩‍👧‍👦</Text>
                            <Text style={styles.patientMetaText}>{patientInfo.relationship}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Patient Details Grid */}
                  <View style={styles.patientDetailsGrid}>
                    {!patientInfo.isSelf && patientInfo.managedBy && (
                      <View style={styles.detailCard}>
                        <View style={styles.detailCardHeader}>
                          <Text style={styles.detailCardIcon}>👨‍💼</Text>
                          <Text style={styles.detailCardLabel}>Managed by</Text>
                        </View>
                        <Text style={styles.detailCardValue}>{patientInfo.managedBy}</Text>
                      </View>
                    )}
                    
                    {patientInfo.email && (
                      <View style={styles.detailCard}>
                        <View style={styles.detailCardHeader}>
                          <Text style={styles.detailCardIcon}>📧</Text>
                          <Text style={styles.detailCardLabel}>Email</Text>
                        </View>
                        <Text style={styles.detailCardValue}>{patientInfo.email}</Text>
                      </View>
                    )}
                    
                    {patientInfo.phone && (
                      <View style={styles.detailCard}>
                        <View style={styles.detailCardHeader}>
                          <Text style={styles.detailCardIcon}>📱</Text>
                          <Text style={styles.detailCardLabel}>Phone</Text>
                        </View>
                        <Text style={styles.detailCardValue}>{patientInfo.phone}</Text>
                      </View>
                    )}
                    
                    {patientInfo.address && (
                      <View style={[styles.detailCard, styles.addressCard]}>
                        <View style={styles.detailCardHeader}>
                          <Text style={styles.detailCardIcon}>📍</Text>
                          <Text style={styles.detailCardLabel}>Address</Text>
                        </View>
                        <Text style={styles.detailCardValue}>{patientInfo.address}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* Doctor Information */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionIcon}>🩺</Text>
                  <Text style={styles.sectionTitle}>Healthcare Provider</Text>
                </View>
              </View>
              <View style={styles.doctorCard}>
                <ProfileImage
                  user={appointment.doctor}
                  size={64}
                  style={styles.doctorAvatar}
                  backgroundColor={'#3B82F6'}
                  textColor={'#FFFFFF'}
                />
                <View style={styles.doctorInfo}>
                  <Text style={styles.doctorName}>
                    Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                  </Text>
                  {appointment.doctor.specialization && (
                    <Text style={styles.doctorSpecialization}>
                      {appointment.doctor.specialization}
                    </Text>
                  )}
                  {appointment.doctor.email && (
                    <Text style={styles.doctorContact}>{appointment.doctor.email}</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Appointment Details */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionIcon}>🗓️</Text>
                  <Text style={styles.sectionTitle}>Appointment Details</Text>
                </View>
              </View>
              <View style={styles.detailsGrid}>
                <View style={styles.detailCard}>
                  <View style={styles.detailCardHeader}>
                    <Text style={styles.detailCardIcon}>📅</Text>
                    <Text style={styles.detailCardLabel}>Date</Text>
                  </View>
                  <Text style={styles.detailCardValue}>
                    {formatDate(appointment.appointmentDate)}
                  </Text>
                </View>
                
                {appointment.queueNumber && (
                  <View style={styles.detailCard}>
                    <View style={styles.detailCardHeader}>
                      <Text style={styles.detailCardIcon}>🎯</Text>
                      <Text style={styles.detailCardLabel}>Queue Number</Text>
                    </View>
                    <Text style={styles.detailCardValue}>#{appointment.queueNumber}</Text>
                  </View>
                )}
                
                {appointment.reasonForVisit && (
                  <View style={styles.detailCard}>
                    <View style={styles.detailCardHeader}>
                      <Text style={styles.detailCardIcon}>💬</Text>
                      <Text style={styles.detailCardLabel}>Reason for Visit</Text>
                    </View>
                    <Text style={styles.detailCardValue}>{appointment.reasonForVisit}</Text>
                  </View>
                )}
                
                {appointment.notes && (
                  <View style={styles.detailCard}>
                    <View style={styles.detailCardHeader}>
                      <Text style={styles.detailCardIcon}>📝</Text>
                      <Text style={styles.detailCardLabel}>Additional Notes</Text>
                    </View>
                    <Text style={styles.detailCardValue}>{appointment.notes}</Text>
                  </View>
                )}
                
                {appointment.status === 'CANCELLED' && appointment.notes?.includes('Cancelled by patient:') && (
                  <View style={[styles.detailCard, styles.cancellationCard]}>
                    <View style={styles.detailCardHeader}>
                      <Text style={styles.detailCardIcon}>⚠️</Text>
                      <Text style={styles.detailCardLabel}>Cancellation Reason</Text>
                    </View>
                    <Text style={styles.detailCardValue}>
                      {appointment.notes.split('Cancelled by patient: ')[1] || 'No reason provided'}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </ScrollView>

          {/* Actions */}
          {canCancel && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  (isUpdatingStatus === appointment.id) && styles.buttonDisabled
                ]}
                onPress={() => setShowCancelModal(true)}
                disabled={isUpdatingStatus === appointment.id}
              >
                {isUpdatingStatus === appointment.id ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.cancelButtonIcon}>✕</Text>
                    <Text style={styles.cancelButtonText}>Cancel Appointment</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
      
      {/* Cancel Confirmation Modal */}
      <ReasonPromptModal
        visible={showCancelModal}
        title="Cancel Appointment"
        description="Please provide a reason for cancellation to help us improve our service."
        placeholder="Enter cancellation reason..."
        loading={cancelLoading}
        onCancel={() => !cancelLoading && setShowCancelModal(false)}
        onSubmit={handleCancelAppointment}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 600,
    height: maxModalHeight,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 24,
    paddingBottom: 16,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '500',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeButtonText: {
    fontSize: 20,
    color: '#64748B',
    fontWeight: '400',
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  statusIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  statusContent: {
    flex: 1,
  },
  statusText: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  statusDescription: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientTypeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  patientTypeText: {
    fontSize: 10,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  patientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  patientAvatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  patientAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  patientAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientStatusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  patientMainInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  metaIcon: {
    fontSize: 10,
    marginRight: 4,
  },
  patientMetaText: {
    fontSize: 12,
    color: '#000000',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientDetailsGrid: {
    gap: 8,
  },
  detailCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addressCard: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  detailCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailCardIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  detailCardLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  detailCardValue: {
    fontSize: 14,
    color: '#000000',
    fontWeight: '600',
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  doctorAvatar: {
    marginRight: 16,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 6,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  doctorSpecialization: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  doctorContact: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  detailsGrid: {
    gap: 10,
  },
  cancellationCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  actions: {
    padding: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  cancelButtonIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

export default AppointmentDetailsModal;