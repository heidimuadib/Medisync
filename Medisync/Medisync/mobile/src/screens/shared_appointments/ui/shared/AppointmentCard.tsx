import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Alert } from 'react-native';
import { Calendar, Stethoscope, User, Cake, Users, MapPin, MessageCircle, FileText, Mail, Phone, Baby, RefreshCw, Play, X, Check } from 'lucide-react-native';
import { BaseAppointment, UserRole, AppointmentStatus, StaffAppointment, DoctorAppointment } from '../../types/appointment.types';
import { appointmentTheme, getStatusColor, getRoleTheme, commonStyles } from '../../theme';
import { canPerformAction, AppointmentAction } from '../../permissions/rolePermissions';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { StaffTheme, StaffCard, StatusBadge } from '../../../STAFF/shared';
import { appointmentService } from '../../services/appointment.service';
import ReasonPromptModal from './ReasonPromptModal';
import { useState } from 'react';

interface AppointmentCardProps {
  appointment: BaseAppointment;
  onPress?: (appointment: BaseAppointment) => void;
  onAction?: (action: string, appointment: BaseAppointment) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
}


const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onPress,
  onAction,
  showActions = true,
  variant = 'default',
  userRole = UserRole.PATIENT,
}) => {
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);

  const roleTheme = getRoleTheme(userRole.toLowerCase() as 'doctor' | 'patient' | 'staff');

  const handlePress = () => {
    if (onPress) {
      onPress(appointment);
    }
  };

  const handleAction = (action: string) => {
    if (onAction) {
      onAction(action, appointment);
    }
  };

  // Format date only (no time for date-only bookings)
  const formatDate = (date: string) => {
    const [year, month, day] = date.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    return { dateStr };
  };

  // Staff-specific date formatting (Dec 13, 2025)
  const formatStaffDate = (date: string) => {
    const [year, month, day] = date.split('-');
    const appointmentDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return appointmentDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const { dateStr } = formatDate(appointment.appointmentDate);
  const staffDateStr = formatStaffDate(appointment.appointmentDate);

  // Get status info like the original
  const getStatusInfo = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
        return { color: '#3B82F6', text: 'Scheduled', bgColor: '#EFF6FF' };
      case AppointmentStatus.IN_PROGRESS:
        return { color: '#F59E0B', text: 'In Progress', bgColor: '#FFFBEB' };
      case AppointmentStatus.COMPLETED:
        return { color: '#10B981', text: 'Completed', bgColor: '#ECFDF5' };
      case AppointmentStatus.CANCELLED:
        return { color: '#EF4444', text: 'Cancelled', bgColor: '#FEF2F2' };
      case AppointmentStatus.NO_SHOW:
        return { color: '#6B7280', text: 'No Show', bgColor: '#F9FAFB' };
      case AppointmentStatus.PENDING:
        return { color: '#F59E0B', text: 'Pending', bgColor: '#FFFBEB' };
      case AppointmentStatus.APPROVED:
        return { color: '#10B981', text: 'Approved', bgColor: '#ECFDF5' };
      case AppointmentStatus.REJECTED:
        return { color: '#EF4444', text: 'Rejected', bgColor: '#FEF2F2' };
      case AppointmentStatus.EXPIRED:
        return { color: '#9CA3AF', text: 'Expired', bgColor: '#F3F4F6' };
      case AppointmentStatus.RESCHEDULED:
        return { color: '#F59E0B', text: 'Rescheduled', bgColor: '#FFFBEB' };
      default:
        return { color: '#6B7280', text: 'Unknown', bgColor: '#F9FAFB' };
    }
  };

  const statusInfo = getStatusInfo(appointment.status);

  // Staff-specific status variant mapping
  const getStaffStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'info' | 'pending' | 'approved' | 'completed' | 'cancelled' => {
    switch (status.toUpperCase()) {
      case 'APPROVED': return 'approved';
      case 'PENDING': return 'pending';
      case 'COMPLETED': return 'completed';
      case 'CANCELLED': return 'cancelled';
      case 'REJECTED': return 'cancelled';
      case 'EXPIRED': return 'cancelled';
      case 'SCHEDULED': return 'info';
      case 'IN_PROGRESS': return 'warning';
      case 'NO_SHOW': return 'error';
      case 'RESCHEDULED': return 'warning';
      default: return 'info';
    }
  };

  // Modern gradient and glassmorphism styles
  const getPlatformStyles = () => {
    const isPending = appointment.status === AppointmentStatus.PENDING;

    const baseStyles = {
      card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 16,
        marginVertical: 6,
        marginHorizontal: Platform.OS === 'web' ? 0 : 12,
        shadowColor: statusInfo.color,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
        borderWidth: 1.5,
        borderColor: isPending ? 'rgba(245, 158, 11, 0.2)' : 'rgba(229, 231, 235, 0.8)',
        overflow: 'hidden' as const,
        position: 'relative' as const,
      },
      compactCard: {
        backgroundColor: isPending ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.9)',
        borderRadius: 12,
        padding: 16,
        marginVertical: 3, // Decreased from 6 to 3
        marginHorizontal: Platform.OS === 'web' ? 0 : 10, // Decreased from 12 to 10 for wider cards
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 6,
        borderWidth: 1,
        borderColor: isPending ? 'rgba(255, 193, 7, 0.3)' : 'rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(15px)',
        overflow: 'hidden' as const,
        position: 'relative' as const,
      },
      detailedCard: {
        backgroundColor: isPending ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.9)',
        borderRadius: 20,
        padding: 24,
        marginVertical: 0,
        marginHorizontal: Platform.OS === 'web' ? 0 : 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
        borderWidth: 1,
        borderColor: isPending ? 'rgba(255, 193, 7, 0.3)' : 'rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(25px)',
        overflow: 'hidden' as const,
        position: 'relative' as const,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();
  const cardStyle = variant === 'compact' ? platformStyles.compactCard :
    variant === 'detailed' ? platformStyles.detailedCard :
      platformStyles.card;

  // Helper functions for relationship and age calculations
  const getRelationshipLabel = (relationship: string): string => {
    const relationshipLabels: any = {
      'SELF': 'Self',
      'SON': 'Son',
      'DAUGHTER': 'Daughter',
      'SPOUSE': 'Spouse',
      'FATHER': 'Father',
      'MOTHER': 'Mother',
      'BROTHER': 'Brother',
      'SISTER': 'Sister',
      'GRANDFATHER': 'Grandfather',
      'GRANDMOTHER': 'Grandmother',
      'UNCLE': 'Uncle',
      'AUNT': 'Aunt',
      'COUSIN': 'Cousin',
      'OTHER': 'Other',
    };
    return relationshipLabels[relationship] || relationship;
  };

  const calculateAge = (dateOfBirth: string): string => {
    if (!dateOfBirth) return '';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  const renderAppointmentInfo = () => {
    switch (userRole) {
      case UserRole.DOCTOR:
        const doctorAppointment = appointment as any;

        const patient = doctorAppointment.patient;
        const isDependentPatient = patient?.relationshipToUser && patient.relationshipToUser !== 'SELF';

        return (
          <View style={styles.patientInfo}>
            <Text style={[styles.patientName, { fontSize: variant === 'compact' ? 16 : 18 }]}>
              {patient?.firstName} {patient?.lastName}
            </Text>
            {variant !== 'compact' && (
              <Text style={styles.patientEmail}>{patient?.email}</Text>
            )}

            {/* Enhanced Patient Information for Dependent Patients */}
            {isDependentPatient && (
              <View style={styles.dependentHeader}>
                <View style={styles.dependentInfoRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                    <Baby size={14} {...({ color: '#92400E' } as any)} />
                    <Text style={styles.dependentLabel}> For:</Text>
                  </View>
                  <Text style={styles.dependentValue}>
                    {patient.firstName} {patient.lastName} ({getRelationshipLabel(patient.relationshipToUser)}, {calculateAge(patient.dateOfBirth || '')})
                  </Text>
                </View>
                <View style={styles.dependentInfoRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                    <User size={14} {...({ color: '#92400E' } as any)} />
                    <Text style={styles.dependentLabel}> Managed by:</Text>
                  </View>
                  <Text style={styles.dependentValue}>
                    {patient.primaryUserFirstName && patient.primaryUserLastName
                      ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
                      : 'Primary Account Holder'
                    }
                  </Text>
                </View>
                {patient.gender && (
                  <View style={styles.dependentInfoRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                      <Users size={14} {...({ color: '#92400E' } as any)} />
                      <Text style={styles.dependentLabel}> Gender:</Text>
                    </View>
                    <Text style={styles.dependentValue}>
                      {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase()}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Patient Information for Self Appointments */}
            {patient?.relationshipToUser === 'SELF' && (
              <View style={styles.selfPatientInfoContainer}>
                <View style={styles.patientInfoRow}>
                  <Text style={styles.patientInfoLabel}>Patient Type:</Text>
                  <Text style={styles.selfPatientInfoText}>Primary Patient</Text>
                </View>
                {patient.dateOfBirth && (
                  <View style={styles.patientInfoRow}>
                    <Text style={styles.patientInfoLabel}>Age:</Text>
                    <Text style={styles.selfPatientInfoText}>
                      {calculateAge(patient.dateOfBirth)} years old
                    </Text>
                  </View>
                )}
                {patient.gender && (
                  <View style={styles.patientInfoRow}>
                    <Text style={styles.patientInfoLabel}>Gender:</Text>
                    <Text style={styles.selfPatientInfoText}>
                      {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase()}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        );

      case UserRole.PATIENT:
        const patientAppointment = appointment as any;
        const doctorName = (() => {
          // Check multiple possible field names for doctor name
          const doctor = patientAppointment?.doctor;
          if (!doctor) {
            return 'Doctor';
          }

          // Try various field name variations
          const fn = doctor.firstName || doctor.first_name || '';
          const ln = doctor.lastName || doctor.last_name || '';

          // If we have both names, combine them
          if (fn && ln) {
            return `${fn} ${ln}`.trim();
          }

          // If we only have one name, use it
          if (fn || ln) {
            return (fn || ln).trim();
          }

          // Fallback to 'Doctor' if no name found
          return 'Doctor';
        })();

        const isPending = appointment.status === AppointmentStatus.PENDING;

        // Get patient information for all appointments (both self and dependent)
        const patientInfo = patientAppointment?.patient;
        const isDependentAppointment = patientInfo && patientInfo.relationship_to_user !== 'SELF';
        const isSelfAppointment = patientInfo && patientInfo.relationship_to_user === 'SELF';

        return (
          <View style={styles.modernHeaderRow}>
            {/* Gradient background overlay for pending appointments */}
            {isPending && (
              <View style={styles.gradientOverlay} />
            )}

            {/* Doctor Avatar with shared profile image - Larger */}
            <View style={{ position: 'relative' }}>
              <ProfileImage
                user={patientAppointment?.doctor}
                size={64}
                backgroundColor={statusInfo.color}
                textColor={'#FFFFFF'}
                showBorder={true}
                borderColor={statusInfo.color}
              />
              {/* Status indicator dot */}
              <View style={{
                position: 'absolute',
                bottom: 2,
                right: 2,
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: statusInfo.color,
                borderWidth: 2,
                borderColor: '#FFFFFF',
              }} />
            </View>

            {/* Doctor Info */}
            <View style={styles.modernHeaderTextWrap}>
              <Text style={[
                styles.modernTitle,
                {
                  fontSize: variant === 'compact' ? 16 : 18,
                  color: '#000000',
                  fontWeight: '700'
                }
              ]}>
                Dr. {doctorName}
              </Text>
              <View style={styles.modernMetaRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{
                    backgroundColor: '#E0E7FF',
                    padding: 6,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Calendar size={14} {...({ color: '#4F46E5', strokeWidth: 2.5 } as any)} />
                  </View>
                  <Text style={[
                    styles.modernMetaText,
                    { color: '#1F2937', fontWeight: '600' }
                  ]}>
                    {dateStr}
                  </Text>
                </View>
                {appointment.queueNumber && (
                  <>
                    <View style={styles.modernDot} />
                    <Text style={[
                      styles.modernMetaText,
                      { color: isPending ? '#A16207' : '#6B7280' }
                    ]}>
                      Queue #{appointment.queueNumber}
                    </Text>
                  </>
                )}
              </View>

              {/* Patient Information for All Appointments */}
              {patientInfo && (
                <View style={[
                  styles.patientInfoContainer,
                  isSelfAppointment && styles.selfPatientInfoContainer
                ]}>
                  <View style={styles.patientInfoRow}>
                    <Text style={styles.patientInfoLabel}>Patient:</Text>
                    <Text style={[
                      styles.patientInfoText,
                      isSelfAppointment && styles.selfPatientInfoText
                    ]}>
                      {(patientInfo.first_name || patientInfo.firstName || '')} {(patientInfo.last_name || patientInfo.lastName || '')}
                    </Text>
                  </View>

                  {/* Show relationship for dependents, "Self" for primary user */}
                  <View style={styles.patientInfoRow}>
                    <Text style={styles.patientInfoLabel}>Relationship:</Text>
                    <Text style={[
                      styles.patientInfoText,
                      isSelfAppointment && styles.selfPatientInfoText
                    ]}>
                      {isSelfAppointment ? 'Self' : getRelationshipLabel(patientInfo.relationship_to_user)}
                    </Text>
                  </View>

                  {/* Show age if available */}
                  {patientInfo.date_of_birth && (
                    <View style={styles.patientInfoRow}>
                      <Text style={styles.patientInfoLabel}>Age:</Text>
                      <Text style={[
                        styles.patientInfoText,
                        isSelfAppointment && styles.selfPatientInfoText
                      ]}>
                        {calculateAge(patientInfo.date_of_birth)} years old
                      </Text>
                    </View>
                  )}

                  {/* Show gender if available */}
                  {patientInfo.gender && (
                    <View style={styles.patientInfoRow}>
                      <Text style={styles.patientInfoLabel}>Gender:</Text>
                      <Text style={[
                        styles.patientInfoText,
                        isSelfAppointment && styles.selfPatientInfoText
                      ]}>
                        {patientInfo.gender.charAt(0).toUpperCase() + patientInfo.gender.slice(1).toLowerCase()}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Modern Status Badge with Gradient */}
            <View style={[
              styles.modernStatusBadge,
              {
                backgroundColor: statusInfo.bgColor,
                borderWidth: 1.5,
                borderColor: statusInfo.color,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 12,
                shadowColor: statusInfo.color,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 2,
              }
            ]}>
              <Text style={[
                styles.modernStatusText,
                { color: statusInfo.color, fontWeight: '700', fontSize: 11, letterSpacing: 0.5 }
              ]}>
                {statusInfo.text.toUpperCase()}
              </Text>
            </View>
          </View>
        );

      case UserRole.STAFF:
        const staffAppointment = appointment as StaffAppointment;
        return (
          <View style={styles.staffAppointmentHeader}>
            <View style={styles.staffPatientInfo}>
              <ProfileImage
                user={staffAppointment.patient}
                size={52}
                backgroundColor={StaffTheme.colors.primary}
                textColor="#FFFFFF"
                showBorder={false}
                style={styles.staffPatientAvatar}
              />
              <View style={styles.staffPatientDetails}>
                <Text style={[styles.staffPatientName, { fontSize: variant === 'compact' ? 16 : 18 }]}>
                  {staffAppointment.patient.firstName} {staffAppointment.patient.lastName}
                </Text>
                <Text style={styles.staffDoctorName}>
                  Dr. {staffAppointment.doctor.firstName} {staffAppointment.doctor.lastName}
                </Text>
              </View>
            </View>
            <StatusBadge
              status={staffAppointment.status}
              variant={getStaffStatusVariant(staffAppointment.status)}
            />
          </View>
        );

      default:
        return null;
    }
  };

  const getAvailableActions = () => {
    if (!showActions) return [];

    const actions = [];

    switch (userRole) {
      case UserRole.DOCTOR:
        if (appointment.status === AppointmentStatus.SCHEDULED) {
          actions.push({ key: 'start', label: 'Start', type: 'primary' });
        }
        if (appointment.status === AppointmentStatus.IN_PROGRESS) {
          actions.push({ key: 'complete', label: 'Complete', type: 'primary' });
          actions.push({ key: 'notes', label: 'Add Notes', type: 'secondary' });
        }
        if (appointment.status === AppointmentStatus.COMPLETED) {
          actions.push({ key: 'notes', label: 'Add Notes', type: 'secondary' });
        }
        break;

      case UserRole.PATIENT:
        if (appointment.status === AppointmentStatus.PENDING) {
          actions.push({ key: 'cancel', label: 'Cancel', type: 'secondary' });
        }
        actions.push({ key: 'details', label: 'Details', type: 'ghost' });
        break;

      case UserRole.STAFF:
        if (appointment.status === AppointmentStatus.PENDING) {
          actions.push({ key: 'approve', label: 'Approve', type: 'primary' });
          actions.push({ key: 'reject', label: 'Reject', type: 'secondary' });
        } else if ([AppointmentStatus.APPROVED, AppointmentStatus.SCHEDULED, AppointmentStatus.RESCHEDULED].includes(appointment.status)) {
          actions.push({ key: 'cancel', label: 'Cancel', type: 'secondary' });
        }
        actions.push({ key: 'details', label: 'Details', type: 'ghost' });
        break;
    }

    return actions;
  };

  const renderActions = () => {
    const actions = getAvailableActions();

    if (actions.length === 0) return null;

    return (
      <View style={styles.footerRow}>
        {actions.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={[
              action.type === 'primary' ? styles.primaryButton :
                action.type === 'secondary' ? styles.secondaryButton :
                  styles.ghostButton
            ]}
            onPress={() => handleAction(action.key)}
          >
            <Text style={[
              action.type === 'primary' ? styles.primaryButtonText :
                action.type === 'secondary' ? styles.secondaryButtonText :
                  styles.ghostButtonText
            ]}>
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={{ flex: 1 }} />
        <Text style={styles.chevron}>›</Text>
      </View>
    );
  };

  if (userRole === UserRole.PATIENT) {
    const appointmentP = appointment as import('../../types/appointment.types').PatientAppointment;
    const isPending = appointmentP.status === AppointmentStatus.PENDING;
    const statusInfo = getStatusInfo(appointmentP.status);
    const patient = appointmentP.patient;
    
    // Robust name resolution
    const pFN = patient?.firstName || (patient as any)?.first_name || '';
    const pLN = patient?.lastName || (patient as any)?.last_name || '';
    const patientFullName = `${pFN} ${pLN}`.trim() || 'Patient';
    
    const doctorFullName = appointmentP.doctor ? `Dr. ${appointmentP.doctor.firstName || (appointmentP.doctor as any)?.first_name || ''} ${appointmentP.doctor.lastName || (appointmentP.doctor as any)?.last_name || ''}`.trim() : 'Doctor';

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.88}
        style={[
          cardStyle,
          {
            shadowColor: '#222',
            shadowOpacity: 0.12,
            shadowRadius: 13,
            shadowOffset: { width: 0, height: 7 },
            elevation: 9,
            backgroundColor: 'rgba(255,255,255,0.96)',
            marginHorizontal: 8,
            marginBottom: 6,
            borderRadius: 26,
            minHeight: 140,
            borderColor: 'transparent',
            borderWidth: 0,
            overflow: 'visible',
          },
        ]}
      >
        {/* Modern bento header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <ProfileImage user={appointmentP.doctor} size={52} style={{ marginRight: 14, borderRadius: 13, borderWidth: 1.5, borderColor: '#e0e7ef' }} backgroundColor={'#3B82F6'} textColor={'#FFFFFF'} />
          <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, color: '#000000', marginBottom: 0, fontWeight: '700', letterSpacing: 0.2, fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui', flex: 1 }}>
                {doctorFullName}
              </Text>
              {/* Status pill on right side */}
              <View style={{
                paddingVertical: 4,
                paddingHorizontal: 10,
                borderRadius: 16,
                borderWidth: 0,
                backgroundColor: statusInfo.bgColor,
                shadowColor: statusInfo.color + '22',
                shadowOpacity: 0.1,
                shadowRadius: 6,
                elevation: 2,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 8,
              }}>
                <Text style={{ color: statusInfo.color, fontWeight: '700', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' }}>{statusInfo.text}</Text>
              </View>
            </View>
            {!!appointmentP.doctor?.specialization && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Stethoscope size={14} {...({ color: '#475569' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 13, color: '#475569', fontWeight: '500', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                  {appointmentP.doctor.specialization}
                </Text>
              </View>
            )}
          </View>
        </View>
        {/* Meta row with date+year and primary/dependent chip */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={14} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
            <Text style={{ fontSize: 13, color: '#334155', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
              {new Date(appointmentP.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
          </View>
          {!!appointmentP.queueNumber && <Text style={{ backgroundColor: '#fef9c3', borderRadius: 8, paddingHorizontal: 8, fontSize: 11, color: '#b45309', fontWeight: 'bold', marginLeft: 0 }}>Queue #{appointmentP.queueNumber}</Text>}
          {/* Primary/Dependent chip instead of ID */}
          <Text style={{
            backgroundColor: (patient?.relationshipToUser || (patient as any)?.relationship_to_user) === 'SELF' ? '#dbeafe' : '#fef3c7',
            color: (patient?.relationshipToUser || (patient as any)?.relationship_to_user) === 'SELF' ? '#2563eb' : '#92400e',
            fontWeight: 'bold', fontSize: 10, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 3, marginLeft: 'auto'
          }}>
            {(patient?.relationshipToUser || (patient as any)?.relationship_to_user) === 'SELF' ? 'Primary' : 'Dependent'}
          </Text>
        </View>
        {/* Patient Section - Robust */}
        {patient && (
          <View style={{ borderRadius: 13, backgroundColor: '#e0f2fe', padding: 14, marginBottom: 9, borderWidth: 1, borderColor: '#bae6fd' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
              <User size={16} {...({ color: '#000000' } as any)} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 15, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                {patientFullName}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 0 }}>
              {(patient.dateOfBirth || (patient as any)?.date_of_birth) && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Cake size={14} {...({ color: '#000000' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 13, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                    {calculateAge(patient.dateOfBirth || (patient as any)?.date_of_birth)} yrs
                  </Text>
                </View>
              )}
              {(patient.gender || (patient as any)?.gender) && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Users size={14} {...({ color: '#000000' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 13, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                    {patient.gender || (patient as any)?.gender}
                  </Text>
                </View>
              )}
              {(patient.relationshipToUser || (patient as any)?.relationship_to_user) !== 'SELF' && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Users size={12} {...({ color: '#14b8a6' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#14b8a6', fontWeight: '600' }}>
                    {getRelationshipLabel(patient.relationshipToUser || (patient as any)?.relationship_to_user)}
                  </Text>
                </View>
              )}
            </View>
            {/* Essential Contact Info - Added Email/Phone */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 4 }}>
              {(patient.email || (patient as any)?.email) && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Mail size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {patient.email || (patient as any)?.email}
                  </Text>
                </View>
              )}
              {(patient.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone) && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Phone size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {patient.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone}
                  </Text>
                </View>
              )}
            </View>
            {/* Address line if present */}
            {(patient.address || (patient as any)?.address) && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                <MapPin size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                  {patient.address || (patient as any)?.address}
                </Text>
              </View>
            )}
          </View>
        )}
        {/* Reason and notes */}
        {!!appointmentP.reasonForVisit && (
          <View style={{ backgroundColor: '#e0e7ef', borderRadius: 8, padding: 11, marginBottom: 4, borderColor: '#dbeafe', borderWidth: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MessageCircle size={14} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
              <Text style={{ fontSize: 13, color: '#334155', fontStyle: 'italic', fontWeight: '600', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                {appointmentP.reasonForVisit}
              </Text>
            </View>
          </View>
        )}
        {!!appointmentP.notes && (
          <View style={{ backgroundColor: '#f9fafb', borderRadius: 8, padding: 9, marginTop: 2, borderColor: '#e0e7ef', borderWidth: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FileText size={12} {...({ color: '#64748B' } as any)} style={{ marginRight: 4 }} />
              <Text style={{ fontSize: 12, color: '#64748B', fontStyle: 'italic', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                {appointmentP.notes}
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  // STAFF CARD ENHANCEMENT
  if (userRole === UserRole.STAFF) {
    const staffAppointment = appointment as StaffAppointment;
    const patient = staffAppointment.patient;
    
    // Robust name resolution for patient
    const pFN = patient?.firstName || (patient as any)?.first_name || '';
    const pLN = patient?.lastName || (patient as any)?.last_name || '';
    const fullName = `${pFN} ${pLN}`.trim() || 'Patient';

    // Robust name resolution for doctor
    const dFN = staffAppointment.doctor?.firstName || (staffAppointment.doctor as any)?.first_name || '';
    const dLN = staffAppointment.doctor?.lastName || (staffAppointment.doctor as any)?.last_name || '';
    const doctorName = `${dFN} ${dLN}`.trim() || 'Doctor';

    const relationship = patient?.relationshipToUser || (patient as any)?.relationship_to_user || '';
    const isSelf = !relationship || relationship.toUpperCase() === 'SELF';
    const relationshipLabel = isSelf ? 'Self' : getRelationshipLabel(relationship);
    const email = patient?.email;
    const phone = patient?.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone;
    const dateOfBirth = patient?.dateOfBirth || (patient as any)?.date_of_birth;
    const gender = patient?.gender;
    const address = patient?.address;
    const reason = staffAppointment.reasonForVisit;
    const doctorSpecialization = staffAppointment.doctor?.specialization;
    const statusInfo = getStatusInfo(staffAppointment.status);

    const calculateAge = (dob: string | undefined): string | null => {
      if (!dob) return null;
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age >= 0 ? `${age}` : null;
    };
    const age = calculateAge(dateOfBirth);
    const genderDisplay = gender ? gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase().replace('_', ' ') : null;

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.88}
        style={[
          cardStyle,
          {
            shadowColor: '#222',
            shadowOpacity: 0.12,
            shadowRadius: 13,
            shadowOffset: { width: 0, height: 7 },
            elevation: 9,
            backgroundColor: 'rgba(255,255,255,0.96)',
            marginHorizontal: 12,
            marginBottom: 6,
            borderRadius: 26,
            minHeight: 140,
            borderColor: 'transparent',
            borderWidth: 0,
            overflow: 'visible',
          },
        ]}
      >
        {/* Modern bento header - Doctor info */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <ProfileImage
            user={staffAppointment.doctor}
            size={52}
            style={{ marginRight: 14, borderRadius: 13, borderWidth: 1.5, borderColor: '#e0e7ef' }}
            backgroundColor={'#3B82F6'}
            textColor={'#FFFFFF'}
          />
          <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{
                fontSize: 16,
                color: '#000000',
                marginBottom: 0,
                fontWeight: '700',
                letterSpacing: 0.2,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
                flex: 1
              }}>
                Dr. {doctorName}
              </Text>
              {/* Status pill on right side */}
              <View style={{
                paddingVertical: 4,
                paddingHorizontal: 10,
                borderRadius: 16,
                borderWidth: 0,
                backgroundColor: statusInfo.bgColor,
                shadowColor: statusInfo.color + '22',
                shadowOpacity: 0.1,
                shadowRadius: 6,
                elevation: 2,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 8,
              }}>
                <Text style={{
                  color: statusInfo.color,
                  fontWeight: '700',
                  fontSize: 10,
                  letterSpacing: 0.5,
                  textTransform: 'uppercase'
                }}>
                  {statusInfo.text}
                </Text>
              </View>
            </View>
            {doctorSpecialization && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Stethoscope size={14} {...({ color: '#475569' } as any)} style={{ marginRight: 4 }} />
                <Text style={{
                  fontSize: 13,
                  color: '#475569',
                  fontWeight: '500',
                  letterSpacing: 0.1,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
                }}>
                  {doctorSpecialization}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Meta row with date and primary/dependent chip */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={14} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
            <Text style={{
              fontSize: 13,
              color: '#334155',
              fontWeight: '700',
              letterSpacing: 0.1,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {staffDateStr}
            </Text>
          </View>
          {/* Primary/Dependent chip */}
          <Text style={{
            backgroundColor: isSelf ? '#dbeafe' : '#fef3c7',
            color: isSelf ? '#2563eb' : '#92400e',
            fontWeight: 'bold',
            fontSize: 10,
            borderRadius: 10,
            paddingHorizontal: 11,
            paddingVertical: 3,
            marginLeft: 'auto'
          }}>
            {isSelf ? 'Primary' : 'Dependent'}
          </Text>
        </View>

        {/* Patient Info Card */}
        <View style={{
          borderRadius: 13,
          backgroundColor: '#e0f2fe',
          padding: 14,
          marginBottom: 9,
          borderWidth: 1,
          borderColor: '#bae6fd'
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
            <User size={16} {...({ color: '#000000' } as any)} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 15,
              color: '#000000',
              fontWeight: '700',
              letterSpacing: 0.1,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {fullName}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 0 }}>
            {age && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Cake size={14} {...({ color: '#000000' } as any)} style={{ marginRight: 4 }} />
                <Text style={{
                  fontSize: 13,
                  color: '#000000',
                  fontWeight: '700',
                  letterSpacing: 0.1,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
                }}>
                  {age} yrs
                </Text>
              </View>
            )}
            {genderDisplay && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Users size={14} {...({ color: '#000000' } as any)} style={{ marginRight: 4 }} />
                <Text style={{
                  fontSize: 13,
                  color: '#000000',
                  fontWeight: '700',
                  letterSpacing: 0.1,
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
                }}>
                  {genderDisplay}
                </Text>
              </View>
            )}
            {!isSelf && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Users size={12} {...({ color: '#14b8a6' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#14b8a6', fontWeight: '600' }}>
                  {relationshipLabel}
                </Text>
              </View>
            )}
          </View>
          {/* Contact info row */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 4 }}>
            {email && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Mail size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1 }}>
                  {email}
                </Text>
              </View>
            )}
            {phone && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Phone size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1 }}>
                  {phone}
                </Text>
              </View>
            )}
          </View>
          {/* Address line if present */}
          {address && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
              <MapPin size={12} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
              <Text style={{
                fontSize: 12,
                color: '#334155',
                fontWeight: '500',
                letterSpacing: 0.1,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
              }}>
                {address}
              </Text>
            </View>
          )}
        </View>

        {/* Dependent info - Primary Patient */}
        {!isSelf && (patient.primaryUserFirstName || (patient as any).primary_user_first_name) && (
          <View style={{
            borderRadius: 13,
            backgroundColor: '#fef3c7',
            padding: 12,
            marginBottom: 9,
            borderWidth: 1,
            borderColor: '#fde68a'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <User size={14} {...({ color: '#92400e' } as any)} style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 13,
                color: '#92400e',
                fontWeight: '700',
                letterSpacing: 0.1
              }}>
                Managed by: {patient.primaryUserFirstName || (patient as any).primary_user_first_name} {patient.primaryUserLastName || (patient as any).primary_user_last_name}
              </Text>
            </View>
          </View>
        )}

        {/* Reason for visit */}
        {reason && (
          <View style={{
            backgroundColor: '#e0e7ef',
            borderRadius: 8,
            padding: 11,
            marginBottom: 4,
            borderColor: '#dbeafe',
            borderWidth: 1
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MessageCircle size={14} {...({ color: '#334155' } as any)} style={{ marginRight: 4 }} />
              <Text style={{
                fontSize: 13,
                color: '#334155',
                fontStyle: 'italic',
                fontWeight: '600',
                letterSpacing: 0.1,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
              }}>
                {reason}
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  // Modern doctor layout - Enhanced to match patient/staff card style
  if (userRole === UserRole.DOCTOR) {
    const doctorAppointment = appointment as DoctorAppointment;
    const patient = doctorAppointment.patient;

    // Robust name resolution
    const pFN = patient?.firstName || (patient as any)?.first_name || '';
    const pLN = patient?.lastName || (patient as any)?.last_name || '';
    const fullName = `${pFN} ${pLN}`.trim() || 'Patient';

    const relationship = patient?.relationshipToUser || (patient as any)?.relationship_to_user || '';
    const isSelf = !relationship || relationship.toUpperCase() === 'SELF';
    const relationshipLabel = isSelf ? 'Self' : getRelationshipLabel(relationship);
    const email = patient?.email;
    const phone = patient?.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone;
    const dateOfBirth = patient?.dateOfBirth || (patient as any)?.date_of_birth;
    const gender = patient?.gender;
    const address = patient?.address;
    const reason = appointment.reasonForVisit;

    const calculateAge = (dob: string | undefined): string | null => {
      if (!dob) return null;
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age >= 0 ? `${age}` : null;
    };

    const age = calculateAge(dateOfBirth);
    const genderDisplay = gender ? gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase().replace('_', ' ') : null;

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.88}
        style={[
          cardStyle,
          {
            shadowColor: '#64748b',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.05,
            shadowRadius: 12,
            elevation: 2,
            backgroundColor: '#FFFFFF',
            marginHorizontal: 12,
            marginBottom: 8,
            borderRadius: 16,
            minHeight: 140,
            borderWidth: 1,
            borderColor: '#f1f5f9',
            overflow: 'visible',
          },
        ]}
      >
        {/* Modern bento header - Patient info */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <ProfileImage
            user={patient}
            size={48}
            style={{ marginRight: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' }}
            backgroundColor={'#3B82F6'}
            textColor={'#FFFFFF'}
          />
          <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{
                fontSize: 16,
                color: '#0f172a',
                marginBottom: 2,
                fontWeight: '700',
                letterSpacing: -0.3,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
                flex: 1
              }}>
                {fullName}
              </Text>
              {/* Status pill on right side */}
              <View style={{
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 8,
                borderWidth: 0,
                backgroundColor: statusInfo.bgColor,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 8,
              }}>
                <Text style={{ color: statusInfo.color, fontWeight: '600', fontSize: 11, letterSpacing: 0.3, textTransform: 'capitalize' }}>
                  {statusInfo.text}
                </Text>
              </View>
            </View>
            {email && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Mail size={12} {...({ color: '#64748b' } as any)} style={{ marginRight: 4 }} />
                <Text style={{
                  fontSize: 13,
                  color: '#64748b',
                  fontWeight: '500',
                  fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
                }}>
                  {email}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Meta row with date and primary/dependent chip */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0' }}>
            <Calendar size={14} {...({ color: '#475569' } as any)} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 13,
              color: '#334155',
              fontWeight: '600',
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {new Date(appointment.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
          </View>
          {appointment.queueNumber && (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff7ed', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#ffedd5' }}>
              <Text style={{
                fontSize: 12,
                color: '#c2410c',
                fontWeight: '600',
              }}>
                Queue #{appointment.queueNumber}
              </Text>
            </View>
          )}
          {/* Primary/Dependent chip */}
          <View style={{
            backgroundColor: isSelf ? '#eff6ff' : '#fef3c7',
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 4,
            marginLeft: 'auto',
            borderWidth: 1,
            borderColor: isSelf ? '#dbeafe' : '#fde68a'
          }}>
            <Text style={{
              color: isSelf ? '#2563eb' : '#b45309',
              fontWeight: '600',
              fontSize: 11,
            }}>
              {isSelf ? 'Primary' : 'Dependent'}
            </Text>
          </View>
        </View>

        {/* Patient Info Card */}
        <View style={{
          borderRadius: 12,
          backgroundColor: '#f8fafc',
          padding: 12,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: '#e2e8f0'
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <User size={14} {...({ color: '#64748b' } as any)} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 12,
              color: '#64748b',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              Patient Details
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 0 }}>
            {age && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 4 }}>Age:</Text>
                <Text style={{
                  fontSize: 13,
                  color: '#0f172a',
                  fontWeight: '600',
                }}>
                  {age}
                </Text>
              </View>
            )}
            {genderDisplay && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 4 }}>Gender:</Text>
                <Text style={{
                  fontSize: 13,
                  color: '#0f172a',
                  fontWeight: '600',
                }}>
                  {genderDisplay}
                </Text>
              </View>
            )}
            {!isSelf && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 4 }}>Rel:</Text>
                <Text style={{ fontSize: 13, color: '#0f172a', fontWeight: '600' }}>
                  {relationshipLabel}
                </Text>
              </View>
            )}
          </View>
          {/* Contact info row */}
          {phone && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#e2e8f0' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Phone size={12} {...({ color: '#64748b' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                  {phone}
                </Text>
              </View>
            </View>
          )}
          {/* Address line if present */}
          {address && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <MapPin size={12} {...({ color: '#64748b' } as any)} style={{ marginRight: 4 }} />
              <Text style={{
                fontSize: 12,
                color: '#334155',
                fontWeight: '500',
              }}>
                {address}
              </Text>
            </View>
          )}
        </View>

        {/* Dependent info - Primary Patient */}
        {!isSelf && (patient?.primaryUserFirstName || (patient as any)?.primary_user_first_name) && (
          <View style={{
            borderRadius: 12,
            backgroundColor: '#fffbeb',
            padding: 12,
            marginBottom: 8,
            borderWidth: 1,
            borderColor: '#fef3c7'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <User size={14} {...({ color: '#b45309' } as any)} style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 12,
                color: '#b45309',
                fontWeight: '600',
                letterSpacing: 0.1
              }}>
                Managed by: {patient?.primaryUserFirstName || (patient as any)?.primary_user_first_name} {patient?.primaryUserLastName || (patient as any)?.primary_user_last_name}
              </Text>
            </View>
          </View>
        )}

        {/* Reason for visit */}
        {reason && (
          <View style={{
            backgroundColor: '#f8fafc',
            borderRadius: 12,
            padding: 12,
            marginBottom: 8,
            borderColor: '#e2e8f0',
            borderWidth: 1
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <MessageCircle size={14} {...({ color: '#64748b' } as any)} style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 12,
                color: '#64748b',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: 0.5
              }}>
                Reason for Visit
              </Text>
            </View>
            <Text style={{
              fontSize: 14,
              color: '#334155',
              fontWeight: '500',
              lineHeight: 20,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {reason}
            </Text>
          </View>
        )}

        {/* Notes if present */}
        {appointment.notes && (
          <View style={{
            backgroundColor: '#fff1f2',
            borderRadius: 12,
            padding: 12,
            marginTop: 4,
            borderColor: '#ffe4e6',
            borderWidth: 1
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <FileText size={14} {...({ color: '#e11d48' } as any)} style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 12,
                color: '#e11d48',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: 0.5
              }}>
                Notes
              </Text>
            </View>
            <Text style={{
              fontSize: 14,
              color: '#881337',
              lineHeight: 20,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {appointment.notes}
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        {showActions && variant !== 'compact' && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {appointment.status === AppointmentStatus.SCHEDULED && (
              <>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#3B82F6',
                    borderRadius: 10,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onPress={() => handleAction('start')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Play size={14} {...({ color: '#FFFFFF' } as any)} style={{ marginRight: 6 }} />
                    <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>
                      Start Consultation
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#F3F4F6',
                    borderRadius: 10,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                  }}
                  onPress={() => handleAction('cancel')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <X size={14} {...({ color: '#374151' } as any)} style={{ marginRight: 6 }} />
                    <Text style={{ color: '#374151', fontWeight: '600', fontSize: 13 }}>
                      Cancel
                    </Text>
                  </View>
                </TouchableOpacity>
              </>
            )}
            {appointment.status === AppointmentStatus.IN_PROGRESS && (
              <>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#10B981',
                    borderRadius: 10,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onPress={() => handleAction('complete')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Check size={14} {...({ color: '#FFFFFF' } as any)} style={{ marginRight: 6 }} />
                    <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>
                      Complete
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#F3F4F6',
                    borderRadius: 10,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                  }}
                  onPress={() => handleAction('notes')}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <FileText size={14} {...({ color: '#374151' } as any)} style={{ marginRight: 6 }} />
                    <Text style={{ color: '#374151', fontWeight: '600', fontSize: 13 }}>
                      Add Notes
                    </Text>
                  </View>
                </TouchableOpacity>
              </>
            )}
            {appointment.status === AppointmentStatus.COMPLETED && (
              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: '#F3F4F6',
                  borderRadius: 10,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                }}
                onPress={() => handleAction('notes')}
              >
                <Text style={{ color: '#374151', fontWeight: '600', fontSize: 13 }}>
                  📝 Add Notes
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  }

  // Use default layout for other roles
  return (
    <TouchableOpacity
      style={[cardStyle, { opacity: appointment.status === AppointmentStatus.CANCELLED ? 0.6 : 1 }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      {/* Header with patient name and status */}
      <View style={styles.header}>
        {renderAppointmentInfo()}
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </View>
      </View>

      {/* Date only (no time for date-only bookings) */}
      <View style={styles.dateTimeContainer}>
        <View style={styles.dateTimeItem}>
          <Text style={styles.dateTimeLabel}>Date</Text>
          <Text style={[styles.dateTimeValue, { fontSize: variant === 'compact' ? 14 : 16 }]}>
            {dateStr}
          </Text>
        </View>
        {appointment.queueNumber && (
          <View style={styles.dateTimeItem}>
            <Text style={styles.dateTimeLabel}>Queue</Text>
            <Text style={[styles.dateTimeValue, { fontSize: variant === 'compact' ? 14 : 16 }]}>
              #{appointment.queueNumber}
            </Text>
          </View>
        )}
      </View>

      {/* Reason for visit */}
      {appointment.reasonForVisit && variant !== 'compact' && (
        <View style={styles.reasonContainer}>
          <Text style={styles.reasonLabel}>Reason</Text>
          <Text style={styles.reasonText}>{appointment.reasonForVisit}</Text>
        </View>
      )}

      {/* Notes */}
      {appointment.notes && variant === 'detailed' && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>{appointment.notes}</Text>
        </View>
      )}

      {/* Actions */}
      {showActions && variant === 'detailed' && userRole === UserRole.PATIENT && appointment.status === AppointmentStatus.APPROVED && (
        <>
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={() => setShowReasonModal(true)}
            >
              <Text style={styles.primaryButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <ReasonPromptModal
            visible={showReasonModal}
            title="Cancel appointment"
            placeholder="Reason for cancellation"
            loading={cancelLoading}
            onCancel={() => { if (!cancelLoading) setShowReasonModal(false); }}
            onSubmit={async (reason) => {
              setCancelLoading(true);
              try {
                await appointmentService.cancelPatientAppointment(appointment.id, reason);
                setShowReasonModal(false);
                Alert.alert('Cancelled', 'Your appointment has been cancelled.');
                // Real-time updates will be handled by socket events
              } catch (err) {
                Alert.alert('Error', 'Failed to cancel appointment.');
              } finally {
                setCancelLoading(false);
              }
            }}
          />
        </>
      )}
      {showActions && variant !== 'compact' && (
        <View style={styles.actionsContainer}>
          {appointment.status === AppointmentStatus.SCHEDULED && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => handleAction('start')}
              >
                <Text style={styles.primaryButtonText}>Start</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => handleAction('cancel')}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </>
          )}
          {appointment.status === AppointmentStatus.IN_PROGRESS && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => handleAction('complete')}
              >
                <Text style={styles.primaryButtonText}>Complete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => handleAction('notes')}
              >
                <Text style={styles.secondaryButtonText}>Add Notes</Text>
              </TouchableOpacity>
            </>
          )}
          {appointment.status === AppointmentStatus.COMPLETED && (
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={() => handleAction('notes')}
            >
              <Text style={styles.secondaryButtonText}>Add Notes</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  // Patient card styles (matches original PatientAppointmentCard)
  card: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    marginBottom: 5, // Decreased from 10 to 5
    elevation: 2,
    boxShadow: '0px 2px 12px rgba(0,0,0,0.06)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    position: 'relative',
    width: Platform.OS === 'web' ? '100%' : '96%', // Increased from 94% to 96% for wider cards
    maxWidth: Platform.OS === 'web' ? 440 : 320, // Increased from 420/300 to 440/320
    alignSelf: 'center',
  },
  cardCompact: {
    padding: 10,
    borderRadius: 10,
    maxWidth: 280,
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    fontSize: 15,
    color: '#0F172A'
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  metaText: {
    color: '#6B7280',
    fontSize: 11
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginLeft: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600'
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8
  },
  reasonWrap: {
    marginTop: 4
  },
  reasonLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2
  },
  reasonText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18
  },
  footerRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  secondaryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  secondaryButtonText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 13,
  },
  ghostButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginLeft: 6,
    backgroundColor: '#FFFFFF',
  },
  ghostButtonText: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 13,
  },
  chevron: {
    color: '#9CA3AF',
    fontSize: 24,
    lineHeight: 24
  },

  // Doctor/Staff card styles (matches original AppointmentCard)
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  patientEmail: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dateTimeItem: {
    flex: 1,
    alignItems: 'center',
  },
  dateTimeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  dateTimeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  reasonContainer: {
    marginBottom: 12,
  },
  notesContainer: {
    marginBottom: 12,
  },
  notesLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },

  // Modern Patient Card Styles
  pendingGradientBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 193, 7, 0.05)',
    borderRadius: 16,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(255, 193, 7, 0.08)',
    borderRadius: 16,
  },
  modernContentContainer: {
    position: 'relative',
    zIndex: 1,
  },
  modernHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 4,
  },
  modernHeaderTextWrap: {
    flex: 1,
  },
  modernTitle: {
    fontWeight: '700',
    fontSize: 18,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  modernMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modernMetaText: {
    fontSize: 13,
    fontWeight: '500',
  },
  modernDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  modernStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  modernStatusText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  modernReasonContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(229, 231, 235, 0.5)',
  },

  // Staff-specific styles
  staffAppointmentCard: {
    marginVertical: 8,
    marginHorizontal: 16,
  },
  staffAppointmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  staffPatientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  staffPatientAvatar: {
    marginRight: 12,
  },
  staffPatientDetails: {
    flex: 1,
  },
  staffPatientName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  staffPatientEmail: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  staffPatientPhone: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  staffPatientMeta: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  staffDoctorName: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  staffDoctorSpec: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  staffStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  staffMetaBadgeRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  staffMetaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  staffDetailIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  staffDetailText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },

  // Modern Doctor Card Styles
  modernCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 14,
    marginTop: 4,
    marginBottom: 6,
    marginHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  modernHeader: {
    backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  modernHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patientInfoModern: {
    flex: 1,
  },
  patientNameModern: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  patientAgeModern: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  statusBadgeModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusIconModern: {
    fontSize: 8,
    color: '#FFFFFF',
    marginRight: 6,
  },
  statusTextModern: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modernInfoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  modernInfoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modernInfoIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  modernInfoContent: {
    flex: 1,
  },
  modernInfoLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  modernInfoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  modernReasonSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9FF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  modernReasonIcon: {
    fontSize: 16,
    marginRight: 10,
    marginTop: 1,
  },
  modernReasonContent: {
    flex: 1,
  },
  modernReasonLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0369A1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  modernReasonText: {
    fontSize: 13,
    color: '#0C4A6E',
    fontWeight: '500',
    lineHeight: 18,
  },
  modernActionsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  modernActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  modernPrimaryButton: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  modernSecondaryButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  modernActionIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  modernPrimaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modernSecondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },

  // Patient Profile Section Styles
  modernProfileSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingTop: 6,
    paddingBottom: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modernProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  modernProfileAvatar: {
    marginRight: 12,
  },
  modernAvatarImage: {
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  modernProfileDetails: {
    flex: 1,
  },
  modernProfileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modernProfileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: -0.2,
    flex: 1,
  },
  modernStatusBadgeSmall: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginLeft: 6,
  },
  modernStatusTextSmall: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modernProfileEmail: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 1,
  },
  modernProfilePhone: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  modernDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modernDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minWidth: '45%',
    flex: 1,
  },
  modernDetailIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  modernDetailContent: {
    flex: 1,
  },
  modernDetailLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  modernDetailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  // Patient Information Styles
  patientInfoContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  selfPatientInfoContainer: {
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  patientInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  patientInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 8,
    minWidth: 80,
  },
  patientInfoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    flex: 1,
  },
  selfPatientInfoText: {
    color: '#1E40AF',
    fontWeight: '700',
  },
  staffRelLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 2,
  },
  selfStaffRelLabel: {
    color: '#2563EB',
    fontWeight: 'bold',
  },
  staffRelationshipPillContainer: {
    marginBottom: 2,
  },
  staffRelationshipPill: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignSelf: 'flex-start',
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: 0.25,
    color: '#fff',
    marginBottom: 2,
  },
  staffRelationshipPillSelf: {
    backgroundColor: '#2563EB', // blue for self
  },
  staffRelationshipPillDependent: {
    backgroundColor: '#14B8A6', // teal for dependents
  },
  // Enhanced Dependent Card Styles
  dependentCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B', // amber accent for dependents
    backgroundColor: '#FFFBEB', // light amber background
  },
  dependentHeader: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  dependentInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dependentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E',
    marginRight: 8,
    minWidth: 100,
  },
  dependentValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#B45309',
    flex: 1,
  },
  enhancedPatientInfo: {
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  enhancedSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  enhancedInfoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  enhancedInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: '45%',
    flex: 1,
  },
  enhancedInfoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 6,
  },
  enhancedInfoValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    flex: 1,
  },
});

// Memoize AppointmentCard to prevent unnecessary re-renders
export default memo(AppointmentCard, (prevProps, nextProps) => {
  // Only re-render if appointment data or handlers actually change
  return (
    prevProps.appointment.id === nextProps.appointment.id &&
    prevProps.appointment.status === nextProps.appointment.status &&
    prevProps.appointment.appointmentDate === nextProps.appointment.appointmentDate &&
    prevProps.appointment.reasonForVisit === nextProps.appointment.reasonForVisit &&
    prevProps.variant === nextProps.variant &&
    prevProps.userRole === nextProps.userRole &&
    prevProps.showActions === nextProps.showActions &&
    prevProps.onPress === nextProps.onPress &&
    prevProps.onAction === nextProps.onAction
  );
});
