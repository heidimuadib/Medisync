import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Alert } from 'react-native';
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
      case 'SCHEDULED': return 'info';
      case 'IN_PROGRESS': return 'warning';
      case 'NO_SHOW': return 'error';
      default: return 'info';
    }
  };

  // Modern gradient and glassmorphism styles
  const getPlatformStyles = () => {
    const isPending = appointment.status === AppointmentStatus.PENDING;
    
    const baseStyles = {
      card: {
        backgroundColor: isPending ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.9)',
        borderRadius: 16,
        padding: 20,
        marginVertical: 8,
        marginHorizontal: Platform.OS === 'web' ? 0 : 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 8,
        borderWidth: 1,
        borderColor: isPending ? 'rgba(255, 193, 7, 0.3)' : 'rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(20px)',
        overflow: 'hidden' as const,
        position: 'relative' as const,
      },
      compactCard: {
        backgroundColor: isPending ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.9)',
        borderRadius: 12,
        padding: 16,
        marginVertical: 6,
        marginHorizontal: Platform.OS === 'web' ? 0 : 12,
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
        marginVertical: 12,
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

  const renderAppointmentInfo = () => {
    switch (userRole) {
      case UserRole.DOCTOR:
        const doctorAppointment = appointment as any;
        return (
          <View style={styles.patientInfo}>
            <Text style={[styles.patientName, { fontSize: variant === 'compact' ? 16 : 18 }]}>
              {doctorAppointment.patient?.firstName} {doctorAppointment.patient?.lastName}
            </Text>
            {variant !== 'compact' && (
              <Text style={styles.patientEmail}>{doctorAppointment.patient?.email}</Text>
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

        return (
          <View style={styles.modernHeaderRow}>
            {/* Gradient background overlay for pending appointments */}
            {isPending && (
              <View style={styles.gradientOverlay} />
            )}
            
            {/* Doctor Avatar with shared profile image */}
            <ProfileImage 
              user={patientAppointment?.doctor} 
              size={48} 
              backgroundColor={isPending ? '#F59E0B' : appointmentTheme.colors.primary}
              textColor={appointmentTheme.colors.white}
            />
            
            {/* Doctor Info */}
            <View style={styles.modernHeaderTextWrap}>
              <Text style={[
                styles.modernTitle,
                { 
                  fontSize: variant === 'compact' ? 16 : 18,
                  color: isPending ? '#92400E' : '#1F2937'
                }
              ]}>
                Dr. {doctorName}
              </Text>
              <View style={styles.modernMetaRow}>
                <Text style={[
                  styles.modernMetaText,
                  { color: isPending ? '#A16207' : '#6B7280' }
                ]}>
                  📅 {dateStr}
                </Text>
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
            </View>
            
            {/* Modern Status Badge */}
            <View style={[
              styles.modernStatusBadge,
              { 
                backgroundColor: isPending ? 'rgba(255, 193, 7, 0.2)' : statusInfo.bgColor,
                borderColor: isPending ? 'rgba(255, 193, 7, 0.4)' : statusInfo.color,
              }
            ]}>
              <Text style={[
                styles.modernStatusText,
                { color: isPending ? '#F59E0B' : statusInfo.color }
              ]}>
                {statusInfo.text}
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
        }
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
    // Use modern patient-specific layout
    const isPending = appointment.status === AppointmentStatus.PENDING;
    
    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[cardStyle, { opacity: appointment.status === AppointmentStatus.CANCELLED ? 0.6 : 1 }]}
      >
        {/* Gradient background for pending appointments */}
        {isPending && (
          <View style={styles.pendingGradientBackground} />
        )}
        
        {/* Main content */}
        <View style={styles.modernContentContainer}>
          {renderAppointmentInfo()}
          
          {/* Reason for visit with modern styling */}
          {appointment.reasonForVisit && (
            <View style={styles.modernReasonContainer}>
              <Text style={[
                styles.modernReasonLabel,
                { color: isPending ? '#A16207' : '#6B7280' }
              ]}>
                Reason for Visit
              </Text>
              <Text style={[
                styles.modernReasonText,
                { color: isPending ? '#92400E' : '#374151' }
              ]}>
                {appointment.reasonForVisit}
              </Text>
            </View>
          )}

          {/* Modern actions */}
          {showActions && variant !== 'compact' && (
            <View style={styles.modernActionsContainer}>
              {getAvailableActions().map((action) => (
                <TouchableOpacity
                  key={action.key}
                  style={[
                    styles.modernActionButton,
                    {
                      backgroundColor: action.type === 'primary' 
                        ? (isPending ? 'rgba(255, 193, 7, 0.2)' : '#3B82F6')
                        : action.type === 'secondary'
                        ? 'rgba(107, 114, 128, 0.1)'
                        : 'transparent',
                      borderColor: action.type === 'primary'
                        ? (isPending ? 'rgba(255, 193, 7, 0.4)' : '#3B82F6')
                        : action.type === 'secondary'
                        ? 'rgba(107, 114, 128, 0.2)'
                        : 'rgba(107, 114, 128, 0.1)',
                    }
                  ]}
                  onPress={() => handleAction(action.key)}
                >
                  <Text style={[
                    styles.modernPrimaryButtonText,
                    {
                      color: action.type === 'primary'
                        ? (isPending ? '#F59E0B' : '#FFFFFF')
                        : action.type === 'secondary'
                        ? '#6B7280'
                        : '#6B7280',
                    }
                  ]}>
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }

// STAFF CARD ENHANCEMENT
if (userRole === UserRole.STAFF) {
  const staffAppointment = appointment as StaffAppointment;
  const fullName = `${staffAppointment.patient.firstName || ''} ${staffAppointment.patient.lastName || ''}`.trim() || 'Unknown Patient';
  const doctorName = `Dr. ${staffAppointment.doctor.firstName || ''} ${staffAppointment.doctor.lastName || ''}`.trim() || 'Unknown Doctor';
  const email = staffAppointment.patient.email;
  const phone = staffAppointment.patient.phoneNumber;
  const dateOfBirth = staffAppointment.patient.dateOfBirth;
  const gender = staffAppointment.patient.gender;
  const address = staffAppointment.patient.address;
  const reason = staffAppointment.reasonForVisit;
  const doctorSpecialization = staffAppointment.doctor.specialization;
  const rejectionReason = staffAppointment.rejectionReason;
  const approvalNotes = staffAppointment.approvalNotes;
  
  // Calculate age from date of birth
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

  const age = calculateAge(dateOfBirth);
  const genderDisplay = gender ? gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase().replace('_', ' ') : null;
  
  return (
    <StaffCard
      onPress={handlePress}
      style={styles.staffAppointmentCard}
      variant="elevated"
    >
      {/* Header: Patient Avatar, Name, Status Badge */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {/* Avatar */}
          <ProfileImage user={staffAppointment.patient} size={40} style={styles.avatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.staffPatientName} numberOfLines={1}>{fullName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              {age && <Text style={styles.staffPatientMeta}>{age}</Text>}
              {age && genderDisplay && <Text style={styles.staffPatientMeta}> • </Text>}
              {genderDisplay && <Text style={styles.staffPatientMeta}>{genderDisplay}</Text>}
            </View>
          </View>
        </View>
        <View>
          <View style={[styles.staffStatusBadge, { backgroundColor: statusInfo.bgColor }]}>  
            <Text style={[styles.statusBadgeText, { color: statusInfo.color }]}>{statusInfo.text}</Text>
          </View>
        </View>
      </View>
      
      {/* Contact Information */}
      {!!email && (
        <View style={styles.metaRow}>
          <Text style={styles.staffDetailIcon}>📧</Text>
          <Text style={styles.staffDetailText} numberOfLines={1}>{email}</Text>
        </View>
      )}
      {!!phone && (
        <View style={styles.metaRow}>
          <Text style={styles.staffDetailIcon}>📱</Text>
          <Text style={styles.staffDetailText} numberOfLines={1}>{phone}</Text>
        </View>
      )}
      {!!address && (
        <View style={styles.metaRow}>
          <Text style={styles.staffDetailIcon}>📍</Text>
          <Text style={styles.staffDetailText} numberOfLines={2}>{address}</Text>
        </View>
      )}
      
      {/* Doctor info */}
      <View style={[styles.metaRow, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E5E7EB' }]}>
        <Text style={styles.staffDetailIcon}>👨‍⚕️</Text>
        <Text style={[styles.staffDetailText, { flex: 1 }]} numberOfLines={1}>{doctorName}</Text>
        {doctorSpecialization && (
          <Text style={[styles.staffDoctorSpec, { marginLeft: 8 }]} numberOfLines={1}>{doctorSpecialization}</Text>
        )}
      </View>
      {/* Date row */}
      <View style={styles.metaRow}>
        <Text style={styles.staffDetailIcon}>📅</Text>
        <Text style={styles.staffDetailText}>{staffDateStr}</Text>
      </View>
      {/* Reason for visit */}
      {reason && (
        <View style={styles.metaRow}>
          <Text style={styles.staffDetailIcon}>📝</Text>
          <Text style={styles.staffDetailText} numberOfLines={2}>{reason}</Text>
        </View>
      )}
      {/* Approval notes, rejection reason (small, badge-like text) */}
      {approvalNotes && (
        <View style={styles.staffMetaBadgeRow}>
          <Text style={[styles.staffMetaBadge, { backgroundColor: '#DEF7EC', color: '#0E9F6E' }]} numberOfLines={2}>Approved: {approvalNotes}</Text>
        </View>
      )}
      {rejectionReason && (
        <View style={styles.staffMetaBadgeRow}>
          <Text style={[styles.staffMetaBadge, { backgroundColor: '#FDE8E8', color: '#F05252' }]} numberOfLines={2}>Rejected: {rejectionReason}</Text>
        </View>
      )}
    </StaffCard>
  );
}

  // Modern doctor layout
  if (userRole === UserRole.DOCTOR) {
    // Type guard: treat as DoctorAppointment
    const doctorAppointment = appointment as DoctorAppointment;
    // DEBUG: Log data
    if (typeof window !== 'undefined' && window && window.console) {
      console.log('DOCTOR APPOINTMENT CARD:', appointment, doctorAppointment.patient);
    }
    const getPatientAge = () => {
      if (!doctorAppointment.patient?.dateOfBirth) return null;
      const today = new Date();
      const birthDate = new Date(doctorAppointment.patient.dateOfBirth);
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    };

    return (
      <TouchableOpacity
        style={[styles.modernCard, { opacity: appointment.status === AppointmentStatus.CANCELLED ? 0.6 : 1 }]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        {/* Patient Profile Section */}
        <View style={styles.modernProfileSection}>
          <View style={styles.modernProfileHeader}>
            <View style={styles.modernProfileAvatar}>
              <ProfileImage
                user={doctorAppointment.patient}
                size={50}
                style={styles.modernAvatarImage}
              />
            </View>
            <View style={styles.modernProfileDetails}>
              <View style={styles.modernProfileNameRow}>
                <Text style={styles.modernProfileName}>
                  {doctorAppointment.patient?.firstName} {doctorAppointment.patient?.lastName}
                </Text>
                <View style={[styles.modernStatusBadgeSmall, { backgroundColor: statusInfo.bgColor }]}>
                  <Text style={[styles.modernStatusTextSmall, { color: statusInfo.color }]}>
                    {statusInfo.text}
                  </Text>
                </View>
              </View>
              <Text style={styles.modernProfileEmail}>{doctorAppointment.patient?.email}</Text>
              <Text style={styles.modernProfilePhone}>{doctorAppointment.patient?.phoneNumber}</Text>
            </View>
          </View>
          
          {/* Patient Details Grid */}
          <View style={styles.modernDetailsGrid}>
            <View style={styles.modernDetailItem}>
              <Text style={styles.modernDetailIcon}>👤</Text>
              <View style={styles.modernDetailContent}>
                <Text style={styles.modernDetailLabel}>Gender</Text>
                <Text style={styles.modernDetailValue}>
                  {doctorAppointment.patient?.gender || 'Not specified'}
                </Text>
              </View>
            </View>
            
            <View style={styles.modernDetailItem}>
              <Text style={styles.modernDetailIcon}>🎂</Text>
              <View style={styles.modernDetailContent}>
                <Text style={styles.modernDetailLabel}>Age</Text>
                <Text style={styles.modernDetailValue}>
                  {getPatientAge() ? `${getPatientAge()} years` : 'Not specified'}
                </Text>
              </View>
            </View>
            
            <View style={styles.modernDetailItem}>
              <Text style={styles.modernDetailIcon}>📍</Text>
              <View style={styles.modernDetailContent}>
                <Text style={styles.modernDetailLabel}>Location</Text>
                <Text style={styles.modernDetailValue}>
                  {doctorAppointment.patient?.address || 'Not specified'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Modern Info Grid */}
        <View style={styles.modernInfoGrid}>
          <View style={styles.modernInfoItem}>
            <Text style={styles.modernInfoIcon}>📅</Text>
            <View style={styles.modernInfoContent}>
              <Text style={styles.modernInfoLabel}>Appointment</Text>
              <Text style={styles.modernInfoValue}>{dateStr}</Text>
            </View>
          </View>
          
          {appointment.queueNumber && (
            <View style={styles.modernInfoItem}>
              <Text style={styles.modernInfoIcon}>🎯</Text>
              <View style={styles.modernInfoContent}>
                <Text style={styles.modernInfoLabel}>Queue</Text>
                <Text style={styles.modernInfoValue}>#{appointment.queueNumber}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Modern Reason Section */}
        {appointment.reasonForVisit && variant !== 'compact' && (
          <View style={styles.modernReasonSection}>
            <Text style={styles.modernReasonIcon}>🏥</Text>
            <View style={styles.modernReasonContent}>
              <Text style={styles.modernReasonLabel}>Reason for Visit</Text>
              <Text style={styles.modernReasonText}>{appointment.reasonForVisit}</Text>
            </View>
          </View>
        )}

        {/* Modern Actions */}
        {showActions && variant !== 'compact' && (
          <View style={styles.modernActionsContainer}>
            {appointment.status === AppointmentStatus.SCHEDULED && (
              <>
                <TouchableOpacity
                  style={[styles.modernActionButton, styles.modernPrimaryButton]}
                  onPress={() => handleAction('start')}
                >
                  <Text style={styles.modernActionIcon}>▶️</Text>
                  <Text style={styles.modernPrimaryButtonText}>Start Consultation</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modernActionButton, styles.modernSecondaryButton]}
                  onPress={() => handleAction('cancel')}
                >
                  <Text style={styles.modernActionIcon}>❌</Text>
                  <Text style={styles.modernSecondaryButtonText}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
            {appointment.status === AppointmentStatus.IN_PROGRESS && (
              <>
                <TouchableOpacity
                  style={[styles.modernActionButton, styles.modernPrimaryButton]}
                  onPress={() => handleAction('complete')}
                >
                  <Text style={styles.modernActionIcon}>✅</Text>
                  <Text style={styles.modernPrimaryButtonText}>Complete</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modernActionButton, styles.modernSecondaryButton]}
                  onPress={() => handleAction('notes')}
                >
                  <Text style={styles.modernActionIcon}>📝</Text>
                  <Text style={styles.modernSecondaryButtonText}>Add Notes</Text>
                </TouchableOpacity>
              </>
            )}
            {appointment.status === AppointmentStatus.COMPLETED && (
              <TouchableOpacity
                style={[styles.modernActionButton, styles.modernSecondaryButton]}
                onPress={() => handleAction('notes')}
              >
                <Text style={styles.modernActionIcon}>📝</Text>
                <Text style={styles.modernSecondaryButtonText}>Add Notes</Text>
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
    marginBottom: 10,
    elevation: 2,
    boxShadow: '0px 2px 12px rgba(0,0,0,0.06)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    position: 'relative',
    width: Platform.OS === 'web' ? '100%' : '94%',
    maxWidth: Platform.OS === 'web' ? 420 : 300,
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
    fontWeight: '600',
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
});

export default AppointmentCard;
