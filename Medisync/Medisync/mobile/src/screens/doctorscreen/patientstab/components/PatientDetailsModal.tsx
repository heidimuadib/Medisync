import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  ActivityIndicator
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Patient } from '../types/patient.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { calculateAge, maskEmail, getRelationshipInfo } from '../utils/patient.utils';
import { useAuth } from '../../../../context/AuthContext';
import { fetchLatestPatientVitals } from '../../../../services/staffService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

/**
 * GLOBAL VITALS MANAGER
 * Handles memory caching and pre-fetching of patient vitals
 * so they are ready BEFORE the modal even opens.
 */
export const VitalsManager = {
  cache: new Map<string, { data: any; timestamp: number }>(),
  loading: new Map<string, Promise<any>>(),

  // Get from cache or fetch if not available
  async getVitals(patientId: string, forceRefresh = false) {
    const cached = this.cache.get(patientId);
    if (!forceRefresh && cached && (Date.now() - cached.timestamp < 300000)) { // 5 min cache
      return cached.data;
    }
    return this.prefetchVitals(patientId);
  },

  // Start a fetch ahead of time
  async prefetchVitals(patientId: string) {
    if (this.loading.has(patientId)) return this.loading.get(patientId);

    const fetchPromise = (async () => {
      try {
        const res = await fetchLatestPatientVitals(patientId);
        const data = res?.vitals || null;
        this.cache.set(patientId, { data, timestamp: Date.now() });
        return data;
      } catch (e) {
        return null; // Silent fail for prefetch
      } finally {
        this.loading.delete(patientId);
      }
    })();

    this.loading.set(patientId, fetchPromise);
    return fetchPromise;
  }
};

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
  const { user } = useAuth();
  const [latestVitals, setLatestVitals] = React.useState<any | null>(null);
  const [vitalsLoading, setVitalsLoading] = React.useState(false);
  const [fetchAttempted, setFetchAttempted] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!visible || !patient?.id) {
        if (!cancelled) setFetchAttempted(false);
        return;
      }

      // 1. Check if Manager already has it (Prefetched by PatientCard)
      const cached = VitalsManager.cache.get(patient.id);
      if (cached) {
        setLatestVitals(cached.data);
        setFetchAttempted(true);
      } else {
        setLatestVitals(null);
        setFetchAttempted(false);
      }

      // 2. Refresh from Manager (this updates cache automatically)
      if (!cancelled) setVitalsLoading(true);

      try {
        const freshVitals = await VitalsManager.getVitals(patient.id);
        if (!cancelled) {
          setLatestVitals(freshVitals);
          setFetchAttempted(true);
        }
      } catch (error) {
        if (!cancelled) setFetchAttempted(true);
      } finally {
        if (!cancelled) setVitalsLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [visible, patient?.id]);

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
                <Text style={styles.headerSubtitle}>Profile overview & latest vitals</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <IconWrapper name="close" size={22} color="#475569" />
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
                  size={48}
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

            {user?.role !== 'DOCTOR' && (
              <View style={styles.patientCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Latest Vitals</Text>
                </View>
                <View style={styles.detailsCard}>
                  {latestVitals ? (
                    <>
                      {latestVitals.weight_kg != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconWeight]}>
                            <IconWrapper name="fitness-center" size={16} color="#1F2937" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Weight</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.weight_kg)} kg</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.height_cm != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconHeight]}>
                            <IconWrapper name="straighten" size={16} color="#0F172A" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Height</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.height_cm)} cm</Text>
                          </View>
                        </View>
                      )}
                      {(latestVitals.weight_kg != null && latestVitals.height_cm != null) && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, { backgroundColor: '#EDE9FE' }]}>
                            <IconWrapper name="speed" size={16} color="#8B5CF6" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>BMI</Text>
                            <Text style={styles.detailValue}>
                              {(latestVitals.weight_kg / Math.pow(latestVitals.height_cm / 100, 2)).toFixed(2)}
                            </Text>
                          </View>
                        </View>
                      )}
                      {(latestVitals.systolic_bp != null || latestVitals.diastolic_bp != null) && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconBP]}>
                            <IconWrapper name="bloodtype" size={16} color="#7F1D1D" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Blood Pressure</Text>
                            <Text style={styles.detailValue}>
                              {latestVitals.systolic_bp != null ? String(latestVitals.systolic_bp) : '-'} / {latestVitals.diastolic_bp != null ? String(latestVitals.diastolic_bp) : '-'} mmHg
                            </Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.temperature_c != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconTemp]}>
                            <IconWrapper name="thermostat" size={16} color="#7C2D12" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Temperature</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.temperature_c)} °C</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.heart_rate_bpm != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconHR]}>
                            <IconWrapper name="favorite" size={16} color="#9F1239" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Heart Rate</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.heart_rate_bpm)} bpm</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.respiratory_rate_bpm != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconRR]}>
                            <IconWrapper name="speed" size={16} color="#1E293B" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Respiratory Rate</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.respiratory_rate_bpm)} breaths/min</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.oxygen_saturation_pct != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconO2]}>
                            <IconWrapper name="opacity" size={16} color="#0C4A6E" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Oxygen Saturation</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.oxygen_saturation_pct)} %</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.pain_scale != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, { backgroundColor: '#FEE2E2' }]}>
                            <IconWrapper name="report-problem" size={16} color="#EF4444" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Pain Scale</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.pain_scale)} / 10</Text>
                          </View>
                        </View>
                      )}
                      {latestVitals.blood_glucose != null && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, { backgroundColor: '#D1FAE5' }]}>
                            <IconWrapper name="bloodtype" size={16} color="#10B981" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Blood Glucose</Text>
                            <Text style={styles.detailValue}>{String(latestVitals.blood_glucose)} mg/dL</Text>
                          </View>
                        </View>
                      )}
                      {(latestVitals.recorded_at || latestVitals.created_at) && (
                        <View style={styles.detailRow}>
                          <View style={[styles.detailIcon, styles.detailIconClock]}>
                            <IconWrapper name="schedule" size={16} color="#1F2937" />
                          </View>
                          <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Recorded At</Text>
                            <Text style={styles.detailValue}>{new Date(latestVitals.recorded_at || latestVitals.created_at).toLocaleString()}</Text>
                          </View>
                        </View>
                      )}
                    </>
                  ) : vitalsLoading && !fetchAttempted ? (
                    <View style={[styles.detailRow, { paddingVertical: 10 }]}>
                      <ActivityIndicator size="small" color="#3b82f6" />
                      <Text style={{ marginLeft: 12, color: '#64748B', fontStyle: 'italic' }}>Checking vitals...</Text>
                    </View>
                  ) : fetchAttempted ? (
                    <View style={styles.detailRow}>
                      <View style={styles.detailContent}>
                        <Text style={[styles.detailValue, { fontStyle: 'italic', color: '#64748B' }]}>No vitals recorded</Text>
                      </View>
                    </View>
                  ) : (
                    <View style={{ height: 40 }} />
                  )}
                </View>
              </View>
            )}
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
    height: Platform.OS === 'web' ? Math.min(screenHeight * 0.8, 640) : screenHeight * 0.86,
    maxHeight: Platform.OS === 'web' ? Math.min(screenHeight * 0.8, 640) : screenHeight * 0.86,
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
    paddingVertical: Platform.OS === 'web' ? 14 : 10,
    paddingHorizontal: Platform.OS === 'web' ? 18 : 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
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
    fontSize: Platform.OS === 'web' ? 22 : 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: Platform.OS === 'web' ? 13 : 12,
    color: '#475569',
    fontWeight: '500',
  },
  closeButton: {
    padding: 6,
    marginLeft: 12,
    ...(Platform.OS === 'web' && { cursor: 'pointer' }),
  },
  headerAccent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    padding: 10,
    backgroundColor: '#eef2ff',
    borderRadius: 12,
  },
  headerAccentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4f46e5',
  },
  headerAccentText: {
    flex: 1,
    fontSize: 12,
    color: '#4338ca',
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: Platform.OS === 'web' ? 18 : 14,
    paddingTop: Platform.OS === 'web' ? 18 : 10,
    paddingBottom: Platform.OS === 'web' ? 26 : 16,
    flexGrow: 1,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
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
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.25,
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
    marginBottom: 16,
  },
  patientDetails: {
    flex: 1,
    marginLeft: 12,
  },
  patientName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 3,
    letterSpacing: -0.25,
  },
  patientType: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
    marginBottom: 3,
  },
  patientSubtitle: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  detailsCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  detailsCardContent: {
    gap: 0,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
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
  detailIconWeight: {
    backgroundColor: '#D1FAE5',
  },
  detailIconHeight: {
    backgroundColor: '#EDE9FE',
  },
  detailIconBP: {
    backgroundColor: '#FEE2E2',
  },
  detailIconTemp: {
    backgroundColor: '#FCE7F3',
  },
  detailIconHR: {
    backgroundColor: '#FCE7F3',
  },
  detailIconRR: {
    backgroundColor: '#D1FAE5',
  },
  detailIconO2: {
    backgroundColor: '#D1FAE5',
  },
  detailIconClock: {
    backgroundColor: '#FEF3C7',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    letterSpacing: 0.15,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0f172a',
    lineHeight: 20,
  },
});

