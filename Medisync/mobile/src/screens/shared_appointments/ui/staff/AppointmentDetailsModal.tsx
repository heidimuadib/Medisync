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
import { MaterialIcons } from '@expo/vector-icons';
import { StaffAppointment } from '../../types/appointment.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { appointmentTheme } from '../../theme';
import ReasonPromptModal from '../shared/ReasonPromptModal';

interface AppointmentDetailsModalProps {
  appointment: StaffAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate: (id: string, status: string, reason?: string) => void;
  isUpdatingStatus: string | null;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

const getRelationshipLabel = (relationship: string): string => {
  switch (relationship?.toUpperCase()) {
    case 'SELF': return 'Self';
    case 'SON': return 'Son';
    case 'DAUGHTER': return 'Daughter';
    case 'SPOUSE': return 'Spouse';
    case 'PARENT': return 'Parent';
    case 'SIBLING': return 'Sibling';
    case 'BROTHER': return 'Brother';
    case 'SISTER': return 'Sister';
    case 'OTHER': return 'Other';
    default: return 'Self';
  }
};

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

  const getStatusColor = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'PENDING': return '#F59E0B';
      case 'APPROVED': return '#10B981';
      case 'REJECTED': return '#EF4444';
      case 'CANCELLED': return '#6B7280';
      case 'COMPLETED': return '#6366F1';
      case 'SCHEDULED': return '#3B82F6';
      case 'IN_PROGRESS': return '#F59E0B';
      case 'NO_SHOW': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'PENDING': return 'Pending Review';
      case 'APPROVED': return 'Confirmed';
      case 'REJECTED': return 'Declined';
      case 'CANCELLED': return 'Cancelled';
      case 'COMPLETED': return 'Completed';
      case 'SCHEDULED': return 'Scheduled';
      case 'IN_PROGRESS': return 'In Progress';
      case 'NO_SHOW': return 'No Show';
      default: return status;
    }
  };

  const calculateAge = (dob: string | undefined): string | null => {
    if (!dob) return null;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
    return age >= 0 ? `${age} years old` : null;
  };

  if (!appointment) return null;

  const patient = appointment.patient;
  const relationship = patient.relationshipToUser || (patient as any).relationship_to_user || '';
  const isDependentPatient = relationship && relationship.toUpperCase() !== 'SELF';
  const patientName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
  const patientAge = calculateAge(patient.dateOfBirth);
  const patientGender = patient.gender ? patient.gender.replace('_', ' ') : '';
  const primaryName = patient.primaryUserFirstName && patient.primaryUserLastName
    ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
    : undefined;

  const handleCancelAppointment = async (reason: string) => {
    setCancelLoading(true);
    try {
      onStatusUpdate(appointment.id, 'CANCELLED', reason);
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
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>Appointment Details</Text>
            <Text style={styles.headerSubtitle}>Review appointment information</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color={appointmentTheme.colors.text.secondary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={false}
          >
            {/* Patient Information Card */}
            <View style={styles.patientCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Patient Information</Text>
                {isDependentPatient ? (
                  <View style={styles.dependentBadge}>
                    <Text style={styles.dependentBadgeTextSmall}>Dependent</Text>
                  </View>
                ) : (
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeTextSmall}>Primary</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.patientInfo}>
                <ProfileImage 
                  user={patient} 
                  size={48} 
                  backgroundColor={isDependentPatient ? '#F59E0B' : appointmentTheme.colors.primary}
                  textColor={appointmentTheme.colors.white}
                  showBorder={true}
                  borderColor={isDependentPatient ? '#F59E0B' : appointmentTheme.colors.primary}
                />
                
                <View style={styles.patientDetails}>
                  <Text style={styles.patientName}>{patientName}</Text>
                  {isDependentPatient && (
                    <Text style={styles.patientType}>
                      {getRelationshipLabel(relationship)} • Managed by {primaryName || 'Primary Account Holder'}
                    </Text>
                  )}
                  {(patientAge || patientGender) && (
                    <Text style={styles.patientSubtitle}>
                      {[patientAge, patientGender].filter(Boolean).join(' • ')}
                    </Text>
                  )}
                </View>
              </View>

              {/* Patient Details Rows - Icon-based */}
              <View style={styles.detailsCard}>
                {patient.email && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <MaterialIcons name="email" size={16} color="#059669" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailValue}>{patient.email}</Text>
                    </View>
                  </View>
                )}

                {patient.phoneNumber && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconPhone]}>
                      <MaterialIcons name="phone" size={16} color="#10B981" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailValue}>{patient.phoneNumber}</Text>
                    </View>
                  </View>
                )}

                {patient.address && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconLocation]}>
                      <MaterialIcons name="location-on" size={16} color="#EF4444" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Address</Text>
                      <Text style={styles.detailValue}>{patient.address}</Text>
                    </View>
                  </View>
                )}

                {patient.dateOfBirth && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconBirthday]}>
                      <MaterialIcons name="cake" size={16} color="#EC4899" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Date of Birth</Text>
                      <Text style={styles.detailValue}>
                        {new Date(patient.dateOfBirth).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </Text>
                    </View>
                  </View>
                )}

                {isDependentPatient && relationship && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconFamily]}>
                      <MaterialIcons name="family-restroom" size={16} color="#F59E0B" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Relationship</Text>
                      <Text style={styles.detailValue}>
                        {getRelationshipLabel(relationship)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Primary Patient Information Card - Only show for dependents */}
            {isDependentPatient && (
              <View style={styles.detailsCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Patient Information</Text>
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeTextSmall}>Primary</Text>
                  </View>
                </View>
                <View style={styles.primaryInfoRow}>
                  <ProfileImage 
                    user={{
                      firstName: patient.primaryUserFirstName,
                      lastName: patient.primaryUserLastName,
                      email: patient.primaryUserEmail || patient.email,
                    }} 
                    size={48} 
                    backgroundColor={appointmentTheme.colors.primary}
                    textColor={appointmentTheme.colors.white}
                    showBorder={true}
                    borderColor={appointmentTheme.colors.primary}
                  />
                  <View style={styles.primaryDetails}>
                    <Text style={styles.primaryName}>
                      {primaryName || 'Primary Account Holder'}
                    </Text>
                    <Text style={styles.primarySubtitle}>Account Holder</Text>
                  </View>
                </View>
                
                {/* Primary Patient Details */}
                {(patient.primaryUserEmail || patient.email) && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <MaterialIcons name="email" size={16} color="#059669" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserEmail || patient.email}</Text>
                    </View>
                  </View>
                )}

                {patient.primaryUserPhone && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconPhone]}>
                      <MaterialIcons name="phone" size={16} color="#10B981" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserPhone}</Text>
                    </View>
                  </View>
                )}

                {patient.primaryUserAddress && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconLocation]}>
                      <MaterialIcons name="location-on" size={16} color="#EF4444" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Address</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserAddress}</Text>
                    </View>
                  </View>
                )}

                {patient.primaryUserDOB && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconBirthday]}>
                      <MaterialIcons name="cake" size={16} color="#EC4899" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Date of Birth</Text>
                      <Text style={styles.detailValue}>
                        {new Date(patient.primaryUserDOB).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </Text>
                    </View>
                  </View>
                )}

                {patient.primaryUserGender && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconFamily]}>
                      <MaterialIcons name="person" size={16} color="#8B5CF6" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Gender</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserGender}</Text>
                    </View>
                  </View>
                )}
                
                {/* Show message if no primary data available */}
                {!patient.primaryUserEmail && !patient.primaryUserPhone && !patient.primaryUserAddress && !patient.primaryUserDOB && !patient.primaryUserGender && (
                  <View style={styles.detailRow}>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailValue, { fontStyle: 'italic', color: '#64748B' }]}>
                        Primary patient information not available
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Doctor Information Card */}
            <View style={styles.detailsCard}>
              <Text style={styles.cardTitle}>Doctor Information</Text>
              <View style={styles.doctorInfoRow}>
                <ProfileImage 
                  user={appointment.doctor} 
                  size={48} 
                  backgroundColor={appointmentTheme.colors.primary}
                  textColor={appointmentTheme.colors.white}
                  showBorder={true}
                  borderColor={appointmentTheme.colors.primary}
                />
                <View style={styles.doctorTextInfo}>
                  <Text style={styles.doctorName}>
                    Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
                  </Text>
                  {appointment.doctor.specialization && (
                    <Text style={styles.doctorSpecialization}>{appointment.doctor.specialization}</Text>
                  )}
                  {appointment.doctor.email && (
                    <Text style={styles.doctorEmail}>{appointment.doctor.email}</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Appointment Information Card */}
            <View style={[styles.detailsCard, styles.appointmentInfoCard]}>
              <Text style={styles.cardTitle}>Appointment Information</Text>
              
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, styles.detailIconDate]}>
                  <MaterialIcons name="event" size={16} color="#3B82F6" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{formatDate(appointment.appointmentDate)}</Text>
                </View>
              </View>

              {appointment.queueNumber && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconQueue]}>
                    <MaterialIcons name="tag" size={16} color="#3B82F6" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Queue Number</Text>
                    <Text style={styles.detailValue}>#{appointment.queueNumber}</Text>
                  </View>
                </View>
              )}

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: `${getStatusColor(appointment.status)}15` }]}>
                  <MaterialIcons name="info" size={16} color={getStatusColor(appointment.status)} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(appointment.status)}</Text>
                  </View>
                </View>
              </View>

              {appointment.reasonForVisit && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <MaterialIcons name="note" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Reason for Visit</Text>
                    <Text style={styles.reasonValue}>{appointment.reasonForVisit}</Text>
                  </View>
                </View>
              )}

              {appointment.notes && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <MaterialIcons name="description" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Additional Notes</Text>
                    <Text style={styles.reasonValue}>{appointment.notes}</Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionButtonsContainer}>
            {appointment.status === 'PENDING' && (
              <>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.approveButton,
                    (isUpdatingStatus === appointment.id) && styles.actionButtonDisabled
                  ]}
                  onPress={() => onStatusUpdate(appointment.id, 'APPROVED')}
                  disabled={isUpdatingStatus === appointment.id}
                  activeOpacity={0.8}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color={appointmentTheme.colors.white} />
                  ) : (
                    <>
                      <MaterialIcons name="check-circle" size={18} color={appointmentTheme.colors.white} />
                      <Text style={styles.actionButtonText}>Approve</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.rejectButton,
                    (isUpdatingStatus === appointment.id) && styles.actionButtonDisabled
                  ]}
                  onPress={() => onStatusUpdate(appointment.id, 'REJECTED')}
                  disabled={isUpdatingStatus === appointment.id}
                  activeOpacity={0.8}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color={appointmentTheme.colors.white} />
                  ) : (
                    <>
                      <MaterialIcons name="cancel" size={18} color={appointmentTheme.colors.white} />
                      <Text style={styles.actionButtonText}>Reject</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
            
            {appointment.status === 'APPROVED' && (
              <>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.completeButton,
                    (isUpdatingStatus === appointment.id) && styles.actionButtonDisabled
                  ]}
                  onPress={() => onStatusUpdate(appointment.id, 'COMPLETED')}
                  disabled={isUpdatingStatus === appointment.id}
                  activeOpacity={0.8}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color={appointmentTheme.colors.white} />
                  ) : (
                    <>
                      <MaterialIcons name="check-circle" size={18} color={appointmentTheme.colors.white} />
                      <Text style={styles.actionButtonText}>Mark Complete</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.cancelButton,
                    (isUpdatingStatus === appointment.id) && styles.actionButtonDisabled
                  ]}
                  onPress={() => setShowCancelModal(true)}
                  disabled={isUpdatingStatus === appointment.id}
                  activeOpacity={0.8}
                >
                  {isUpdatingStatus === appointment.id ? (
                    <ActivityIndicator size="small" color={appointmentTheme.colors.white} />
                  ) : (
                    <>
                      <MaterialIcons name="close" size={18} color={appointmentTheme.colors.white} />
                      <Text style={styles.actionButtonText}>Cancel</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.modal || 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? appointmentTheme.spacing.lg : appointmentTheme.spacing.md,
  },
  modalContent: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: appointmentTheme.borderRadius.lg || 20,
    width: Platform.OS === 'web' ? '85%' : '96%',
    maxWidth: Platform.OS === 'web' ? 600 : '100%',
    height: Platform.OS === 'web' ? '85%' : '90%',
    maxHeight: Platform.OS === 'web' ? '85%' : '90%',
    ...appointmentTheme.shadows.xl,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  headerSection: {
    position: 'relative',
    alignItems: 'center',
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: appointmentTheme.colors.border,
    flexShrink: 0,
  },
  closeButton: {
    position: 'absolute',
    top: appointmentTheme.spacing.xs,
    right: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.xs,
  },
  headerTitle: {
    fontSize: appointmentTheme.typography.sizes.md || 18,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 1,
  },
  headerSubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 14,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: appointmentTheme.spacing.md,
    paddingTop: appointmentTheme.spacing.xs,
    paddingBottom: appointmentTheme.spacing.xs,
  },
  patientCard: {
    marginTop: 0,
    marginBottom: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.secondary || '#F8FAFC',
    borderRadius: appointmentTheme.borderRadius.md || 12,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  cardTitle: {
    fontSize: appointmentTheme.typography.sizes.md || 16,
    fontWeight: appointmentTheme.typography.weights.semibold || '600',
    color: appointmentTheme.colors.text.primary,
  },
  dependentBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm || 8,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  primaryBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm || 8,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  dependentBadgeTextSmall: {
    fontSize: appointmentTheme.typography.sizes.xs || 10,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: '#92400E',
    letterSpacing: 0.3,
  },
  primaryBadgeTextSmall: {
    fontSize: appointmentTheme.typography.sizes.xs || 10,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: appointmentTheme.spacing.sm,
  },
  patientDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  patientName: {
    fontSize: appointmentTheme.typography.sizes.md || 16,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 3,
    lineHeight: 20,
  },
  patientType: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: 2,
    lineHeight: 16,
  },
  patientSubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
    lineHeight: 16,
  },
  primaryInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: appointmentTheme.spacing.xs,
    marginBottom: appointmentTheme.spacing.xs,
  },
  primaryDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  primaryName: {
    fontSize: appointmentTheme.typography.sizes.sm || 14,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
    lineHeight: 18,
  },
  primarySubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
    lineHeight: 14,
  },
  detailsCard: {
    marginBottom: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.secondary || '#F8FAFC',
    borderRadius: appointmentTheme.borderRadius.md || 12,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.sm,
  },
  appointmentInfoCard: {
    marginBottom: 4,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: appointmentTheme.spacing.xs,
  },
  doctorTextInfo: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  doctorName: {
    fontSize: appointmentTheme.typography.sizes.sm || 14,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 1,
  },
  doctorSpecialization: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
    marginBottom: 2,
  },
  doctorEmail: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    color: appointmentTheme.colors.text.secondary,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: appointmentTheme.spacing.xs,
    paddingTop: appointmentTheme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: appointmentTheme.colors.primaryLight || '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.sm,
  },
  detailIconEmail: {
    backgroundColor: '#05966915',
  },
  detailIconPhone: {
    backgroundColor: '#10B98115',
  },
  detailIconLocation: {
    backgroundColor: '#EF444415',
  },
  detailIconBirthday: {
    backgroundColor: '#EC489915',
  },
  detailIconFamily: {
    backgroundColor: '#F59E0B15',
  },
  detailIconQueue: {
    backgroundColor: '#3B82F615',
  },
  detailIconDate: {
    backgroundColor: '#3B82F615',
  },
  detailIconNote: {
    backgroundColor: '#6366F115',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: appointmentTheme.typography.sizes.xs || 10,
    fontWeight: appointmentTheme.typography.weights.semibold || '600',
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  detailValue: {
    fontSize: appointmentTheme.typography.sizes.sm || 14,
    fontWeight: appointmentTheme.typography.weights.semibold || '600',
    color: appointmentTheme.colors.text.primary,
    lineHeight: 18,
  },
  reasonValue: {
    fontSize: appointmentTheme.typography.sizes.sm || 14,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm || 8,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: appointmentTheme.typography.sizes.xs || 10,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
    gap: appointmentTheme.spacing.xs,
    flexShrink: 0,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.sm || 8,
    gap: 6,
    ...appointmentTheme.shadows.sm,
  },
  actionButtonText: {
    fontSize: appointmentTheme.typography.sizes.xs || 12,
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.white,
  },
  approveButton: {
    backgroundColor: appointmentTheme.colors.success || '#10B981',
  },
  rejectButton: {
    backgroundColor: appointmentTheme.colors.error || '#EF4444',
  },
  completeButton: {
    backgroundColor: appointmentTheme.colors.primary || '#6366F1',
  },
  cancelButton: {
    backgroundColor: appointmentTheme.colors.error || '#DC2626',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
});

export default React.memo(AppointmentDetailsModal);
