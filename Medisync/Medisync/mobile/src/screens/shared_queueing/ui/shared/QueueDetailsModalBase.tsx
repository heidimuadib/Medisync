import React, { useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  Dimensions
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { QueueStatus, QueueType, Patient, Doctor } from '../../types/queue.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { GSYPharmaColors } from '../../theme';
import type { ReactNode } from 'react';
import { useAuth } from '../../../../context/AuthContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export interface QueueAction {
  label: string;
  icon: string;
  onPress: () => void;
  variant: 'primary' | 'success' | 'error' | 'secondary' | 'warning';
  isLoading?: boolean;
  isDisabled?: boolean;
}

export interface QueueDetailsModalBaseProps {
  visible: boolean;
  onClose: () => void;
  // Patient info
  patient?: Patient;
  showPatientInfo?: boolean;
  // Doctor info
  doctor?: Doctor;
  showDoctorInfo?: boolean;
  // Queue info
  queueNumber?: string | number;
  status: QueueStatus;
  queueType?: QueueType;
  reasonForVisit?: string;
  createdAt?: string;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  // Actions
  actions?: QueueAction[];
  // Custom sections
  customSections?: ReactNode;
  // Header
  title?: string;
  subtitle?: string;
  // Vitals
  showLatestVitals?: boolean;
  fetchLatestVitals?: (patientId: string) => Promise<any>;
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
    default: return 'Self';
  }
};

const getStatusColor = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING: return '#f59e0b';
    case QueueStatus.ARRIVED: return '#10b981';
    case QueueStatus.CALLING: return '#3b82f6';
    case QueueStatus.SERVING: return '#8b5cf6';
    case QueueStatus.DONE: return '#6b7280';
    case QueueStatus.CANCELLED: return '#ef4444';
    case QueueStatus.SKIPPED: return '#f97316';
    default: return '#6b7280';
  }
};

const getStatusText = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING: return 'Waiting';
    case QueueStatus.ARRIVED: return 'Arrived';
    case QueueStatus.CALLING: return 'Calling';
    case QueueStatus.SERVING: return 'Serving';
    case QueueStatus.DONE: return 'Done';
    case QueueStatus.CANCELLED: return 'Cancelled';
    case QueueStatus.SKIPPED: return 'Skipped';
    default: return 'Unknown';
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

const QueueDetailsModalBase: React.FC<QueueDetailsModalBaseProps> = ({
  visible,
  onClose,
  patient,
  showPatientInfo = true,
  doctor,
  showDoctorInfo = false,
  queueNumber,
  status,
  queueType,
  reasonForVisit,
  createdAt,
  checkInTime,
  consultationStartTime,
  consultationEndTime,
  actions = [],
  customSections,
  title = 'Queue Entry Details',
  subtitle = 'Review patient information and queue status',
  showLatestVitals = false,
  fetchLatestVitals,
}) => {
  const { user } = useAuth();
  if (!visible) return null;

  const relationship = patient?.relationshipToUser || '';
  const isDependentPatient = relationship && relationship.toUpperCase() !== 'SELF';
  const patientName = patient ? `${patient.firstName || ''} ${patient.lastName || ''}`.trim() : '';
  const patientAge = calculateAge(patient?.dateOfBirth);
  const patientGender = patient?.gender ? patient.gender.replace('_', ' ') : '';
  const primaryName = patient?.primaryUserFirstName && patient?.primaryUserLastName
    ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
    : undefined;

  const statusColor = getStatusColor(status);
  const statusText = getStatusText(status);

  const [latestVitals, setLatestVitals] = useState<any | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!visible || !showLatestVitals || !patient?.id || !fetchLatestVitals) {
        if (!cancelled) setLatestVitals(null);
        return;
      }
      try {
        let v = await fetchLatestVitals(patient.id);
        if (!v && (patient as any).primaryPatientId && (patient as any).primaryPatientId !== patient.id) {
          // Fallback for dependents/partial patients: try primary patient's ID
          try {
            v = await fetchLatestVitals((patient as any).primaryPatientId);
          } catch { }
        }
        if (!cancelled) setLatestVitals(v || null);
      } catch {
        if (!cancelled) setLatestVitals(null);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [visible, showLatestVitals, patient?.id, fetchLatestVitals]);

  const getActionButtonStyle = (variant: QueueAction['variant']) => {
    switch (variant) {
      case 'primary':
        return styles.primaryActionButton;
      case 'success':
        return styles.successButton;
      case 'error':
        return styles.errorButton;
      case 'warning':
        return styles.warningButton;
      case 'secondary':
        return styles.secondaryButton;
      default:
        return styles.secondaryButton;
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
            <Text style={styles.headerTitle}>{title}</Text>
            <Text style={styles.headerSubtitle}>{subtitle}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color={GSYPharmaColors.neutral.gray500} />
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
            {showPatientInfo && patient && (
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
                    backgroundColor={isDependentPatient ? '#F59E0B' : GSYPharmaColors.primary.main}
                    textColor={GSYPharmaColors.neutral.white}
                    showBorder={true}
                    borderColor={isDependentPatient ? '#F59E0B' : GSYPharmaColors.primary.main}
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

                {/* Patient Details Rows */}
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

                  {patientGender && (
                    <View style={styles.detailRow}>
                      <View style={[styles.detailIcon, styles.detailIconGender]}>
                        <MaterialIcons name="person" size={16} color="#8B5CF6" />
                      </View>
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Gender</Text>
                        <Text style={styles.detailValue}>
                          {patientGender.charAt(0).toUpperCase() + patientGender.slice(1)}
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
            )}

            {/* Primary Patient Information Card - Only show for dependents */}
            {showPatientInfo && patient && isDependentPatient && (
              <View style={styles.detailsCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Primary Patient Information</Text>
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
                    backgroundColor={GSYPharmaColors.primary.main}
                    textColor={GSYPharmaColors.neutral.white}
                    showBorder={true}
                    borderColor={GSYPharmaColors.primary.main}
                  />
                  <View style={styles.primaryDetails}>
                    <Text style={styles.primaryName}>
                      {primaryName || 'Primary Account Holder'}
                    </Text>
                    <Text style={styles.primarySubtitle}>Account Holder</Text>
                  </View>
                </View>

                {/* Primary Patient Details */}
                {patient.primaryUserEmail && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <MaterialIcons name="email" size={16} color="#059669" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserEmail}</Text>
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
                    <View style={[styles.detailIcon, styles.detailIconGender]}>
                      <MaterialIcons name="person" size={16} color="#8B5CF6" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Gender</Text>
                      <Text style={styles.detailValue}>{patient.primaryUserGender}</Text>
                    </View>
                  </View>
                )}

                {!patient.primaryUserEmail && !patient.primaryUserPhone && !patient.primaryUserAddress && !patient.primaryUserDOB && !patient.primaryUserGender && (
                  <View style={styles.detailRow}>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailValue, { fontStyle: 'italic', color: GSYPharmaColors.neutral.gray500 }]}>
                        Primary patient information not available
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Latest Vitals */}
            {user?.role !== 'DOCTOR' && showLatestVitals && (
              <View style={styles.detailsCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Latest Vitals</Text>
                </View>
                {latestVitals ? (
                  <>
                    {latestVitals.weight_kg != null && (
                      <View style={styles.detailRow}>
                        <View style={[styles.detailIcon, styles.detailIconWeight]}>
                          <MaterialIcons name="fitness-center" size={16} color="#059669" />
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
                          <MaterialIcons name="straighten" size={16} color="#8B5CF6" />
                        </View>
                        <View style={styles.detailContent}>
                          <Text style={styles.detailLabel}>Height</Text>
                          <Text style={styles.detailValue}>{String(latestVitals.height_cm)} cm</Text>
                        </View>
                      </View>
                    )}
                    {(latestVitals.systolic_bp != null || latestVitals.diastolic_bp != null) && (
                      <View style={styles.detailRow}>
                        <View style={[styles.detailIcon, styles.detailIconBP]}>
                          <MaterialIcons name="bloodtype" size={16} color="#EF4444" />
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
                          <MaterialIcons name="thermostat" size={16} color="#F59E0B" />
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
                          <MaterialIcons name="favorite" size={16} color="#EC4899" />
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
                          <MaterialIcons name="speed" size={16} color="#3B82F6" />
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
                          <MaterialIcons name="opacity" size={16} color="#0EA5E9" />
                        </View>
                        <View style={styles.detailContent}>
                          <Text style={styles.detailLabel}>Oxygen Saturation</Text>
                          <Text style={styles.detailValue}>{String(latestVitals.oxygen_saturation_pct)} %</Text>
                        </View>
                      </View>
                    )}
                    {(latestVitals.recorded_at || latestVitals.created_at) && (
                      <View style={styles.detailRow}>
                        <View style={[styles.detailIcon, styles.detailIconClock]}>
                          <MaterialIcons name="schedule" size={16} color="#64748B" />
                        </View>
                        <View style={styles.detailContent}>
                          <Text style={styles.detailLabel}>Recorded At</Text>
                          <Text style={styles.detailValue}>{new Date(latestVitals.recorded_at || latestVitals.created_at).toLocaleString()}</Text>
                        </View>
                      </View>
                    )}
                  </>
                ) : (
                  <View style={styles.detailRow}>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailValue, { fontStyle: 'italic', color: GSYPharmaColors.neutral.gray500 }]}>No vitals recorded</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Doctor Information Card */}
            {showDoctorInfo && doctor && (
              <View style={styles.detailsCard}>
                <Text style={styles.cardTitle}>Doctor Information</Text>
                <View style={styles.doctorInfoRow}>
                  <ProfileImage
                    user={doctor}
                    size={48}
                    backgroundColor={GSYPharmaColors.primary.main}
                    textColor={GSYPharmaColors.neutral.white}
                    showBorder={true}
                    borderColor={GSYPharmaColors.primary.main}
                  />
                  <View style={styles.doctorTextInfo}>
                    <Text style={styles.doctorName}>
                      Dr. {doctor.firstName} {doctor.lastName}
                    </Text>
                    {doctor.specialization && (
                      <Text style={styles.doctorSpecialization}>{doctor.specialization}</Text>
                    )}
                    {doctor.email && (
                      <Text style={styles.doctorEmail}>{doctor.email}</Text>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* Custom Sections */}
            {customSections}

            {/* Queue Information Card */}
            <View style={[styles.detailsCard, styles.queueInfoCard]}>
              <Text style={styles.cardTitle}>Queue Information</Text>

              {queueNumber !== undefined && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconQueue]}>
                    <MaterialIcons name="tag" size={16} color="#3B82F6" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Queue Number</Text>
                    <Text style={styles.detailValue}>MS-{queueNumber}</Text>
                  </View>
                </View>
              )}

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: `${statusColor}15` }]}>
                  <MaterialIcons name="info" size={16} color={statusColor} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                    <Text style={styles.statusText}>{statusText}</Text>
                  </View>
                </View>
              </View>

              {queueType && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconType]}>
                    <MaterialIcons name="event-note" size={16} color="#8B5CF6" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Type</Text>
                    <Text style={styles.detailValue}>
                      {queueType === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                    </Text>
                  </View>
                </View>
              )}

              {createdAt && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconTime]}>
                    <MaterialIcons name="schedule" size={16} color="#06B6D4" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Joined</Text>
                    <Text style={styles.detailValue}>
                      {new Date(createdAt).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Text>
                    <Text style={styles.detailValueTime}>
                      {new Date(createdAt).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  </View>
                </View>
              )}

              {checkInTime && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconTime]}>
                    <MaterialIcons name="check-circle" size={16} color="#10B981" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Check-in Time</Text>
                    <Text style={styles.detailValue}>
                      {new Date(checkInTime).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  </View>
                </View>
              )}

              {consultationStartTime && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconTime]}>
                    <MaterialIcons name="play-arrow" size={16} color="#8B5CF6" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Consultation Started</Text>
                    <Text style={styles.detailValue}>
                      {new Date(consultationStartTime).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  </View>
                </View>
              )}

              {consultationEndTime && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconTime]}>
                    <MaterialIcons name="check-circle" size={16} color="#10B981" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Consultation Ended</Text>
                    <Text style={styles.detailValue}>
                      {new Date(consultationEndTime).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Text>
                  </View>
                </View>
              )}

              {reasonForVisit && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <MaterialIcons name="note" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Reason for Visit</Text>
                    <Text style={styles.reasonValue}>{reasonForVisit}</Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          {actions.length > 0 && (
            <View style={styles.actionButtonsContainer}>
              {actions.map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.actionButton,
                    getActionButtonStyle(action.variant),
                    (action.isLoading || action.isDisabled) && styles.actionButtonDisabled
                  ]}
                  onPress={action.onPress}
                  disabled={action.isLoading || action.isDisabled}
                  activeOpacity={0.8}
                >
                  {action.isLoading ? (
                    <ActivityIndicator size="small" color={action.variant === 'secondary' ? '#6366F1' : GSYPharmaColors.neutral.white} />
                  ) : (
                    <>
                      <MaterialIcons name={action.icon as any} size={18} color={action.variant === 'secondary' ? '#6366F1' : GSYPharmaColors.neutral.white} />
                      <Text style={[
                        styles.actionButtonText,
                        action.variant === 'secondary' && { color: '#6366F1' }
                      ]}>
                        {action.label}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: GSYPharmaColors.background.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 16 : 12,
  },
  modalContent: {
    backgroundColor: GSYPharmaColors.neutral.white,
    borderRadius: 20,
    width: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 600) : screenWidth * 0.95,
    maxWidth: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 600) : screenWidth * 0.95,
    height: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    maxHeight: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    shadowColor: GSYPharmaColors.shadow.dark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  headerSection: {
    position: 'relative',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: GSYPharmaColors.border.light,
    flexShrink: 0,
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 12,
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    textAlign: 'center',
    lineHeight: 14,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 8,
    flexGrow: 1,
  },
  patientCard: {
    marginTop: 0,
    marginBottom: 12,
    padding: 12,
    backgroundColor: GSYPharmaColors.neutral.gray50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: GSYPharmaColors.neutral.gray900,
  },
  dependentBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  primaryBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  dependentBadgeTextSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
    letterSpacing: 0.3,
  },
  primaryBadgeTextSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  patientDetails: {
    flex: 1,
    marginLeft: 12,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 3,
    lineHeight: 20,
  },
  patientType: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    marginBottom: 2,
    lineHeight: 16,
  },
  patientSubtitle: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    lineHeight: 16,
  },
  primaryInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 8,
  },
  primaryDetails: {
    flex: 1,
    marginLeft: 12,
  },
  primaryName: {
    fontSize: 14,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 2,
    lineHeight: 18,
  },
  primarySubtitle: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    lineHeight: 14,
  },
  detailsCard: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: GSYPharmaColors.neutral.gray50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  queueInfoCard: {
    marginBottom: 4,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  doctorTextInfo: {
    flex: 1,
    marginLeft: 12,
  },
  doctorName: {
    fontSize: 14,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 1,
  },
  doctorSpecialization: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    fontStyle: 'italic',
    marginBottom: 2,
  },
  doctorEmail: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: GSYPharmaColors.border.light,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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
  detailIconGender: {
    backgroundColor: '#8B5CF615',
  },
  detailIconQueue: {
    backgroundColor: '#3B82F615',
  },
  detailIconType: {
    backgroundColor: '#8B5CF615',
  },
  detailIconTime: {
    backgroundColor: '#06B6D415',
  },
  detailIconNote: {
    backgroundColor: '#6366F115',
  },
  detailIconWeight: {
    backgroundColor: '#05966915',
  },
  detailIconHeight: {
    backgroundColor: '#8B5CF615',
  },
  detailIconBP: {
    backgroundColor: '#EF444415',
  },
  detailIconTemp: {
    backgroundColor: '#F59E0B15',
  },
  detailIconHR: {
    backgroundColor: '#EC489915',
  },
  detailIconRR: {
    backgroundColor: '#3B82F615',
  },
  detailIconO2: {
    backgroundColor: '#0EA5E915',
  },
  detailIconClock: {
    backgroundColor: '#64748B15',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: GSYPharmaColors.neutral.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: GSYPharmaColors.neutral.gray900,
    lineHeight: 18,
  },
  detailValueTime: {
    fontSize: 12,
    fontWeight: '400',
    color: GSYPharmaColors.neutral.gray500,
    marginTop: 2,
  },
  reasonValue: {
    fontSize: 14,
    color: GSYPharmaColors.neutral.gray500,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: GSYPharmaColors.border.light,
    gap: 8,
    flexShrink: 0,
    backgroundColor: GSYPharmaColors.neutral.white,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: GSYPharmaColors.neutral.white,
  },
  primaryActionButton: {
    backgroundColor: GSYPharmaColors.primary.main,
  },
  successButton: {
    backgroundColor: GSYPharmaColors.status.success,
  },
  errorButton: {
    backgroundColor: GSYPharmaColors.status.error,
  },
  warningButton: {
    backgroundColor: '#F59E0B',
  },
  secondaryButton: {
    backgroundColor: GSYPharmaColors.neutral.gray100,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
});

export default QueueDetailsModalBase;

