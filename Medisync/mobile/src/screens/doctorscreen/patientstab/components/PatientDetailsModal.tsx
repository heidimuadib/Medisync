import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  Dimensions,
  Platform
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Patient } from '../types/patient.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { calculateAge, maskEmail, getRelationshipInfo } from '../utils/patient.utils';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface PatientDetailsModalProps {
  visible: boolean;
  patient: Patient | null;
  onClose: () => void;
}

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
    default: return 'Primary Account Holder';
  }
};

const IconWrapper: React.FC<{ name: string; size: number; color: string }> = ({ name, size, color }) => {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialIcons name={name as any} size={size} color={color} />
    </View>
  );
};

export default function PatientDetailsModal({ visible, patient, onClose }: PatientDetailsModalProps) {
  if (!visible || !patient) return null;

  const age = calculateAge(patient.dateOfBirth);
  const { isPrimary, relationshipLabel } = getRelationshipInfo(patient);
  const patientName = `${patient.firstName} ${patient.lastName}`.trim();
  const gender = patient.gender ? patient.gender.replace('_', ' ').charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase() : '';
  const primaryAge = patient.primaryPatient?.dateOfBirth ? calculateAge(patient.primaryPatient.dateOfBirth) : null;
  const primaryGender = patient.primaryPatient?.gender ? patient.primaryPatient.gender.replace('_', ' ').charAt(0).toUpperCase() + patient.primaryPatient.gender.slice(1).toLowerCase() : '';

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
            <View style={styles.headerContent}>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>Patient Details</Text>
                <Text style={styles.headerSubtitle}>Complete patient information</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <IconWrapper name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={true}
            scrollEnabled={true}
          >
            {/* Patient Information Card */}
            <View style={styles.patientCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Patient Information</Text>
                <View style={[styles.badge, isPrimary ? styles.primaryBadge : styles.dependentBadge]}>
                  <Text style={[styles.badgeText, isPrimary ? styles.primaryBadgeText : styles.dependentBadgeText]}>
                    {isPrimary ? 'Primary' : 'Dependent'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.patientInfo}>
                <ProfileImage 
                  user={patient} 
                  size={56} 
                  backgroundColor={isPrimary ? '#3b82f6' : '#f59e0b'}
                  textColor="#ffffff"
                  showBorder={true}
                  borderColor={isPrimary ? '#3b82f6' : '#f59e0b'}
                />
                
                <View style={styles.patientDetails}>
                  <Text style={styles.patientName}>{patientName}</Text>
                  {!isPrimary && (
                    <Text style={styles.patientType}>
                      {getRelationshipLabel(patient.relationshipToUser || '')} • Managed by Primary Account Holder
                    </Text>
                  )}
                  {(age !== null || gender) && (
                    <Text style={styles.patientSubtitle}>
                      {[age !== null ? `${age} years old` : null, gender].filter(Boolean).join(' • ')}
                    </Text>
                  )}
                </View>
              </View>

              {/* Patient Details Rows */}
              <View style={styles.detailsCard}>
                {patient.email && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <IconWrapper name="email" size={16} color="#059669" />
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
                      <IconWrapper name="phone" size={16} color="#10B981" />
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
                      <IconWrapper name="location-on" size={16} color="#EF4444" />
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
                      <IconWrapper name="cake" size={16} color="#EC4899" />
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

                {gender && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconGender]}>
                      <IconWrapper name="person" size={16} color="#8B5CF6" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Gender</Text>
                      <Text style={styles.detailValue}>{gender}</Text>
                    </View>
                  </View>
                )}

                {!isPrimary && patient.relationshipToUser && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconFamily]}>
                      <IconWrapper name="family-restroom" size={16} color="#F59E0B" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Relationship</Text>
                      <Text style={styles.detailValue}>
                        {getRelationshipLabel(patient.relationshipToUser)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Primary Patient Information Card - Always show for dependents */}
            {!isPrimary && (
              <View style={styles.patientCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Patient Information</Text>
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeTextSmall}>Primary</Text>
                  </View>
                </View>

                {patient.primaryPatient && (patient.primaryPatient.firstName || patient.primaryPatient.lastName || patient.primaryPatient.email || 
                 patient.primaryPatient.phoneNumber || patient.primaryPatient.address || 
                 patient.primaryPatient.dateOfBirth || patient.primaryPatient.gender) ? (
                  <>
                    <View style={styles.patientInfo}>
                      <ProfileImage 
                        user={{
                          firstName: patient.primaryPatient.firstName || '',
                          lastName: patient.primaryPatient.lastName || '',
                          email: patient.primaryPatient.email || '',
                        }} 
                        size={56} 
                        backgroundColor="#3b82f6"
                        textColor="#ffffff"
                        showBorder={true}
                        borderColor="#3b82f6"
                      />
                      
                      <View style={styles.patientDetails}>
                        <Text style={styles.patientName}>
                          {patient.primaryPatient.firstName || ''} {patient.primaryPatient.lastName || ''}
                        </Text>
                        {(primaryAge !== null || primaryGender) && (
                          <Text style={styles.patientSubtitle}>
                            {[primaryAge !== null ? `${primaryAge} years old` : null, primaryGender].filter(Boolean).join(' • ')}
                          </Text>
                        )}
                        {!primaryAge && !primaryGender && (
                          <Text style={styles.patientSubtitle}>Account Holder</Text>
                        )}
                      </View>
                    </View>

                    <View style={styles.detailsCard}>
                      {patient.primaryPatient.email && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconEmail]}>
                            <IconWrapper name="email" size={16} color="#059669" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Email</Text>
                            <Text style={styles.detailValue}>{maskEmail(patient.primaryPatient.email)}</Text>
                          </View>
                        </View>
                      )}

                      {patient.primaryPatient.phoneNumber && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconPhone]}>
                            <IconWrapper name="phone" size={16} color="#10B981" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Phone</Text>
                            <Text style={styles.detailValue}>{patient.primaryPatient.phoneNumber}</Text>
                          </View>
                        </View>
                      )}

                      {patient.primaryPatient.address && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconLocation]}>
                            <IconWrapper name="location-on" size={16} color="#EF4444" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Address</Text>
                            <Text style={styles.detailValue}>{patient.primaryPatient.address}</Text>
                          </View>
                        </View>
                      )}

                      {patient.primaryPatient.dateOfBirth && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconBirthday]}>
                            <IconWrapper name="cake" size={16} color="#EC4899" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Date of Birth</Text>
                            <Text style={styles.detailValue}>
                              {new Date(patient.primaryPatient.dateOfBirth).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </Text>
                          </View>
                        </View>
                      )}

                      {patient.primaryPatient.gender && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconGender]}>
                            <IconWrapper name="person" size={16} color="#8B5CF6" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Gender</Text>
                            <Text style={styles.detailValue}>
                              {patient.primaryPatient.gender.charAt(0).toUpperCase() + patient.primaryPatient.gender.slice(1).toLowerCase()}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  </>
                ) : (
                  <View style={styles.detailsCard}>
                    <View style={styles.detailRow}>
                      <View style={styles.detailContent}>
                        <Text style={[styles.detailValue, { fontStyle: 'italic', color: '#64748B' }]}>
                          Primary patient information not available
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 20 : 0,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 600) : screenWidth * 0.95,
    height: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    maxHeight: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerSection: {
    paddingVertical: Platform.OS === 'web' ? 16 : 12,
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#f9fafb',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flexShrink: 0,
    ...(Platform.OS === 'web' && {
      minHeight: 60,
    }),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Platform.OS === 'web' ? 24 : 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: Platform.OS === 'web' ? 14 : 13,
    color: '#64748b',
    fontWeight: '500',
  },
  closeButton: {
    padding: 4,
    marginLeft: 12,
    ...(Platform.OS === 'web' && { cursor: 'pointer' }),
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: Platform.OS === 'web' ? 20 : 16,
    paddingTop: Platform.OS === 'web' ? 20 : 12,
    paddingBottom: Platform.OS === 'web' ? 40 : 20,
    flexGrow: 1,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3b82f6',
  },
  dependentBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#f59e0b',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  primaryBadgeText: {
    color: '#1e40af',
  },
  dependentBadgeText: {
    color: '#92400e',
  },
  primaryBadgeTextSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1e40af',
    letterSpacing: 0.3,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  patientDetails: {
    flex: 1,
    marginLeft: 16,
  },
  patientName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  patientType: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 4,
  },
  patientSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  detailsCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  detailsCardContent: {
    gap: 0,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  detailIconEmail: {
    backgroundColor: '#D1FAE5',
  },
  detailIconPhone: {
    backgroundColor: '#D1FAE5',
  },
  detailIconLocation: {
    backgroundColor: '#FEE2E2',
  },
  detailIconBirthday: {
    backgroundColor: '#FCE7F3',
  },
  detailIconGender: {
    backgroundColor: '#EDE9FE',
  },
  detailIconFamily: {
    backgroundColor: '#FEF3C7',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    lineHeight: 20,
  },
});

