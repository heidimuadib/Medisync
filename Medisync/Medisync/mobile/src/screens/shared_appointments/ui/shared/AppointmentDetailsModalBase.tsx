import React, { useMemo, useEffect, useLayoutEffect, useState } from 'react';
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
import type { ReactNode } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { BaseAppointment, Patient, Doctor } from '../../types/appointment.types';
import { ProfileImage } from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { appointmentTheme } from '../../theme';
import { useAuth } from '../../../../context/AuthContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Pre-render icons off-screen to ensure they're loaded
const IconPreloader: React.FC = () => {
  return (
    <View style={{ position: 'absolute', left: -9999, opacity: 0, pointerEvents: 'none' }}>
      <MaterialIcons name="email" size={16} />
      <MaterialIcons name="phone" size={16} />
      <MaterialIcons name="location-on" size={16} />
      <MaterialIcons name="cake" size={16} />
      <MaterialIcons name="person" size={16} />
      <MaterialIcons name="family-restroom" size={16} />
      <MaterialIcons name="event" size={16} />
      <MaterialIcons name="tag" size={16} />
      <MaterialIcons name="info" size={16} />
      <MaterialIcons name="note" size={16} />
      <MaterialIcons name="description" size={16} />
      <MaterialIcons name="close" size={24} />
    </View>
  );
};

// Icon wrapper component to ensure proper sizing and prevent layout shifts
const IconWrapper: React.FC<{ name: string; size: number; color: string }> = ({ name, size, color }) => {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialIcons name={name as any} size={size} color={color} />
    </View>
  );
};

export interface AppointmentAction {
  label: string;
  icon: string;
  onPress: () => void;
  variant: 'primary' | 'success' | 'error' | 'secondary';
  isLoading?: boolean;
}

export interface AppointmentDetailsModalBaseProps {
  appointment: BaseAppointment | null;
  visible: boolean;
  onClose: () => void;
  // Patient info
  patient?: Patient;
  showPatientInfo?: boolean;
  // Doctor info
  doctor?: Doctor;
  showDoctorInfo?: boolean;
  // Actions
  actions?: AppointmentAction[];
  // Custom sections
  customSections?: ReactNode;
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

const AppointmentDetailsModalBase: React.FC<AppointmentDetailsModalBaseProps> = ({
  appointment,
  visible,
  onClose,
  patient,
  showPatientInfo = true,
  doctor,
  showDoctorInfo = false,
  actions = [],
  customSections,
  title = 'Appointment Details',
  subtitle = 'Review appointment information',
  showLatestVitals = false,
  fetchLatestVitals,
}) => {
  const { user } = useAuth();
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

  const [latestVitals, setLatestVitals] = useState<any | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Don't fetch vitals for doctors on this modal (per user request)
    if (user?.role === 'DOCTOR') {
      if (!cancelled) setLatestVitals(null);
      return;
    }
    
    const loadVitals = async () => {
      if (!visible || !showLatestVitals || !patient?.id || !fetchLatestVitals) {
        if (!cancelled) setLatestVitals(null);
        return;
      }
      try {
        const v = await fetchLatestVitals(patient.id);
        if (!cancelled) setLatestVitals(v || null);
      } catch {
        if (!cancelled) setLatestVitals(null);
      }
    };
    loadVitals();
    return () => { cancelled = true; };
  }, [visible, showLatestVitals, patient?.id, fetchLatestVitals, user?.role]);

  if (!appointment) {
    console.warn('⚠️ AppointmentDetailsModalBase: No appointment provided');
    return null;
  }

  const relationship = patient?.relationshipToUser || '';
  const isDependentPatient = relationship && 
    relationship.trim() !== '' && 
    relationship.toUpperCase() !== 'SELF' && 
    relationship.toUpperCase() !== 'PRIMARY';

  // Debug logging
  useEffect(() => {
    if (visible && appointment) {
      console.log('🔍 AppointmentDetailsModalBase Debug:', {
        visible,
        hasAppointment: !!appointment,
        appointmentId: appointment?.id,
        appointmentStatus: appointment?.status,
        hasPatient: !!patient,
        patientName: patient ? `${patient.firstName} ${patient.lastName}` : 'N/A',
        hasDoctor: !!doctor,
        showPatientInfo,
        showDoctorInfo,
        actionsCount: actions.length,
        title,
        subtitle,
        relationship,
        isDependentPatient,
      });
      console.log('📋 Appointment Data:', JSON.stringify(appointment, null, 2));
      console.log('👤 Patient Data:', JSON.stringify(patient, null, 2));
      console.log('👨‍⚕️ Doctor Data:', JSON.stringify(doctor, null, 2));
      console.log('🔗 Relationship:', relationship, '| Is Dependent:', isDependentPatient);
      console.log('👥 Primary User Fields:', {
        firstName: patient?.primaryUserFirstName,
        lastName: patient?.primaryUserLastName,
        email: patient?.primaryUserEmail,
        phone: patient?.primaryUserPhone,
        address: patient?.primaryUserAddress,
        dob: patient?.primaryUserDOB,
        gender: patient?.primaryUserGender,
      });
    }
  }, [visible, appointment, patient, doctor, showPatientInfo, showDoctorInfo, actions.length, title, subtitle, relationship, isDependentPatient]);
  const patientName = patient ? `${patient.firstName || ''} ${patient.lastName || ''}`.trim() : '';
  const patientAge = calculateAge(patient?.dateOfBirth);
  const patientGender = patient?.gender ? patient.gender.replace('_', ' ') : '';
  const primaryName = patient?.primaryUserFirstName && patient?.primaryUserLastName
    ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
    : undefined;

  const statusColor = getStatusColor(appointment.status);
  const statusText = getStatusText(appointment.status);


  const getActionButtonStyle = (variant: AppointmentAction['variant']) => {
    switch (variant) {
      case 'primary':
        return styles.primaryActionButton;
      case 'success':
        return styles.successButton;
      case 'error':
        return styles.cancelButton;
      case 'secondary':
        return styles.secondaryButton;
      default:
        return styles.secondaryButton;
    }
  };

  if (!visible) {
    return <IconPreloader />; // Always render preloader even when modal is hidden
  }

  return (
    <>
      {/* Preload icons off-screen - always rendered to ensure they're loaded */}
      <IconPreloader />
      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
        onRequestClose={onClose}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
          {/* Header Section - Always visible */}
          <View style={styles.headerSection}>
            <View style={styles.headerContent}>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>{title || 'Appointment Details'}</Text>
                {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <IconWrapper name="close" size={24} color={appointmentTheme.colors.text.secondary} />
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={false}
            scrollEnabled={true}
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

                  {patientGender && (
                    <View style={styles.detailRow}>
                      <View style={[styles.detailIcon, styles.detailIconGender]}>
                        <IconWrapper name="person" size={16} color="#8B5CF6" />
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
                        <IconWrapper name="family-restroom" size={16} color="#F59E0B" />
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
                              <IconWrapper name="fitness-center" size={16} color="#059669" />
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
                              <IconWrapper name="straighten" size={16} color="#8B5CF6" />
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
                              <IconWrapper name="bloodtype" size={16} color="#EF4444" />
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
                              <IconWrapper name="thermostat" size={16} color="#F59E0B" />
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
                              <IconWrapper name="favorite" size={16} color="#EC4899" />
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
                              <IconWrapper name="speed" size={16} color="#3B82F6" />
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
                              <IconWrapper name="opacity" size={16} color="#0EA5E9" />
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
                              <IconWrapper name="schedule" size={16} color="#64748B" />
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
                          <Text style={[styles.detailValue, { fontStyle: 'italic', color: appointmentTheme.colors.text.secondary }]}>
                            No vitals recorded
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}

            {/* Primary Patient Information Card - Only show for dependents with primary user info (not for primary patients) */}
            {showPatientInfo && patient && isDependentPatient && (
              (patient.primaryUserFirstName || patient.primaryUserLastName || patient.primaryUserEmail || patient.primaryUserPhone || patient.primaryUserAddress || patient.primaryUserDOB || patient.primaryUserGender) &&
              // Ensure primary user name is different from patient name (extra safety check)
              !(patient.primaryUserFirstName === patient.firstName && patient.primaryUserLastName === patient.lastName)
            ) && (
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
                {patient.primaryUserEmail && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <IconWrapper name="email" size={16} color="#059669" />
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
                      <IconWrapper name="phone" size={16} color="#10B981" />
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
                      <MaterialIcons name="location-on" size={16} color="#EF4444" style={{ width: 16, height: 16 }} />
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
                      <MaterialIcons name="cake" size={16} color="#EC4899" style={{ width: 16, height: 16 }} />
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
                      <MaterialIcons name="person" size={16} color="#8B5CF6" style={{ width: 16, height: 16 }} />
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
                      <Text style={[styles.detailValue, { fontStyle: 'italic', color: '#64748B' }]}>
                        Primary patient information not available
                      </Text>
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
                    backgroundColor={appointmentTheme.colors.primary}
                    textColor={appointmentTheme.colors.white}
                    showBorder={true}
                    borderColor={appointmentTheme.colors.primary}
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

            {/* Appointment Information Card */}
            <View style={[styles.detailsCard, styles.appointmentInfoCard]}>
              <Text style={styles.cardTitle}>Appointment Information</Text>
              
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, styles.detailIconDate]}>
                  <IconWrapper name="event" size={16} color="#3B82F6" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{formatDate(appointment.appointmentDate)}</Text>
                </View>
              </View>

              {(appointment as any).queueNumber && (
                <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconQueue]}>
                    <IconWrapper name="tag" size={16} color="#3B82F6" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Queue Number</Text>
                    <Text style={styles.detailValue}>#{(appointment as any).queueNumber}</Text>
                  </View>
                </View>
              )}

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: `${statusColor}15` }]}>
                  <IconWrapper name="info" size={16} color={statusColor} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                    <Text style={styles.statusText}>{statusText}</Text>
                  </View>
                </View>
              </View>

              {(appointment as any).reasonForVisit && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <IconWrapper name="note" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Reason for Visit</Text>
                    <Text style={styles.reasonValue}>{(appointment as any).reasonForVisit}</Text>
                  </View>
                </View>
              )}

              {(appointment as any).notes && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <IconWrapper name="description" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Additional Notes</Text>
                    <Text style={styles.reasonValue}>{(appointment as any).notes}</Text>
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
                    action.isLoading && styles.actionButtonDisabled
                  ]}
                  onPress={action.onPress}
                  disabled={action.isLoading}
                  activeOpacity={0.8}
                >
                  {action.isLoading ? (
                    <ActivityIndicator size="small" color={action.variant === 'secondary' ? '#6366F1' : appointmentTheme.colors.white} />
                  ) : (
                    <>
                      <IconWrapper name={action.icon} size={18} color={action.variant === 'secondary' ? '#6366F1' : appointmentTheme.colors.white} />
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
    </>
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
    width: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 600) : screenWidth * 0.95,
    maxWidth: Platform.OS === 'web' ? Math.min(screenWidth * 0.9, 600) : screenWidth * 0.95,
    height: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    maxHeight: Platform.OS === 'web' ? Math.min(screenHeight * 0.85, 700) : screenHeight * 0.9,
    ...appointmentTheme.shadows.xl,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  headerSection: {
    paddingVertical: Platform.OS === 'web' ? 16 : appointmentTheme.spacing.sm,
    paddingHorizontal: Platform.OS === 'web' ? 20 : appointmentTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border || '#E5E7EB',
    backgroundColor: appointmentTheme.colors.background.secondary || '#F9FAFB',
    flexShrink: 0,
    ...(Platform.OS === 'web' && {
      minHeight: 60,
    }),
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  headerTextContainer: {
    flex: 1,
    paddingRight: 40, // Space for close button
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 16 : appointmentTheme.spacing.xs,
    right: Platform.OS === 'web' ? 20 : appointmentTheme.spacing.sm,
    padding: Platform.OS === 'web' ? 8 : appointmentTheme.spacing.xs,
    zIndex: 10,
    ...(Platform.OS === 'web' && {
      cursor: 'pointer',
    }),
  },
  headerTitle: {
    fontSize: Platform.OS === 'web' ? 20 : (appointmentTheme.typography.sizes.md || 18),
    fontWeight: appointmentTheme.typography.weights.bold || '700',
    color: appointmentTheme.colors.text.primary || '#111827',
    marginBottom: 4,
    ...(Platform.OS === 'web' && {
      lineHeight: 28,
    }),
  },
  headerSubtitle: {
    fontSize: Platform.OS === 'web' ? 14 : (appointmentTheme.typography.sizes.xs || 12),
    color: appointmentTheme.colors.text.secondary || '#6B7280',
    lineHeight: Platform.OS === 'web' ? 20 : 14,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: appointmentTheme.spacing.md,
    paddingTop: appointmentTheme.spacing.xs,
    paddingBottom: Platform.OS === 'web' ? 40 : 20,
    flexGrow: 1,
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
    minWidth: 28,
    minHeight: 28,
    borderRadius: 14,
    backgroundColor: appointmentTheme.colors.primaryLight || '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.sm,
    flexShrink: 0,
    // Ensure container is always visible even if icon hasn't loaded yet
    overflow: 'hidden',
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
  detailIconDate: {
    backgroundColor: '#3B82F615',
  },
  detailIconNote: {
    backgroundColor: '#6366F115',
  },
  detailIconWeight: {
    backgroundColor: '#10B98115',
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
    backgroundColor: appointmentTheme.colors.white,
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
  primaryActionButton: {
    backgroundColor: appointmentTheme.colors.primary || '#3B82F6',
  },
  successButton: {
    backgroundColor: appointmentTheme.colors.success || '#10B981',
  },
  cancelButton: {
    backgroundColor: appointmentTheme.colors.error || '#EF4444',
  },
  secondaryButton: {
    backgroundColor: appointmentTheme.colors.background.secondary || '#F3F4F6',
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
});

export default AppointmentDetailsModalBase;

