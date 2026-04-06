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

  const calculateAge = (dateOfBirth: string | null | undefined): string => {
    if (!dateOfBirth || dateOfBirth === '') return '';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    if (isNaN(birthDate.getTime())) return ''; // Prevent "NaN yrs"
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age.toString() : '0';
  };

  const renderAppointmentInfo = () => {
    switch (userRole) {
      case UserRole.DOCTOR:
        return null; // Handled by early return in main component body

      case UserRole.PATIENT:
        return null; // Handled by early return in main component body

      case UserRole.STAFF:
        return null; // Handled by early return in main component body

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
          actions.push({ key: 'reschedule', label: 'Reschedule', type: 'primary' });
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
    
    // Robust resolution for patient fields
    const pFN = patient?.firstName || (patient as any)?.first_name || (appointmentP as any)?.patientFirstName || (appointmentP as any)?.patient_first_name || (appointmentP as any)?.firstName || '';
    const pLN = patient?.lastName || (patient as any)?.last_name || (appointmentP as any)?.patientLastName || (appointmentP as any)?.patient_last_name || (appointmentP as any)?.lastName || '';
    const patientFullName = `${pFN} ${pLN}`.trim() || 'Patient';
    
    const email = patient?.email || (patient as any)?.patient_email || (appointmentP as any)?.email || (appointmentP as any)?.patientEmail || (appointmentP as any)?.patient_email;
    const phone = patient?.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone || (appointmentP as any)?.phoneNumber || (appointmentP as any)?.patientPhone || (appointmentP as any)?.patient_phone_number;
    const dob = patient?.dateOfBirth || (patient as any)?.date_of_birth || (appointmentP as any)?.dateOfBirth || (appointmentP as any)?.patientDateOfBirth || (appointmentP as any)?.patient_date_of_birth;
    const gender = patient?.gender || (patient as any)?.patient_gender || (appointmentP as any)?.gender || (appointmentP as any)?.patientGender || (appointmentP as any)?.patient_gender;
    const address = patient?.address || (patient as any)?.patient_address || (appointmentP as any)?.address || (appointmentP as any)?.patientAddress || (appointmentP as any)?.patient_address;
    
    const doctorFullName = appointmentP.doctor ? `Dr. ${appointmentP.doctor.firstName || (appointmentP.doctor as any)?.first_name || ''} ${appointmentP.doctor.lastName || (appointmentP.doctor as any)?.last_name || ''}`.trim() : 'Doctor';

    const age = dob ? calculateAge(dob) : null;
    const genderDisplay = gender ? (gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase().replace('_', ' ')) : null;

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
            marginHorizontal: Platform.OS === 'web' ? 0 : 8,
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
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
              <Text style={{ fontSize: 16, color: '#000000', marginBottom: 0, fontWeight: '700', letterSpacing: 0.2, fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui', flex: 1, minWidth: 120 }}>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={14} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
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
        {/* Patient Section - Robust (Checks multiple fields if nested patient is null) */}
        {(pFN || pLN || dob || gender || email || phone || address) && (
          <View style={{ borderRadius: 13, backgroundColor: '#e0f2fe', padding: 14, marginBottom: 9, borderWidth: 1, borderColor: '#bae6fd' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
              <User size={16} {...({ color: '#0284c7' } as any)} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 15, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                {patientFullName}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 0 }}>
              {age && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Cake size={14} {...({ color: '#f97316' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 13, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                    {age} yrs
                  </Text>
                </View>
              )}
              {genderDisplay && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Users size={14} {...({ color: '#8b5cf6' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 13, color: '#000000', fontWeight: '700', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                    {genderDisplay}
                  </Text>
                </View>
              )}
              {(patient.relationshipToUser || (patient as any)?.relationship_to_user) !== 'SELF' && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Baby size={12} {...({ color: '#14b8a6' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#14b8a6', fontWeight: '600' }}>
                    {getRelationshipLabel(patient.relationshipToUser || (patient as any)?.relationship_to_user)}
                  </Text>
                </View>
              )}
            </View>
            {/* Essential Contact Info - Added Email/Phone */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 4 }}>
              {email && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Mail size={12} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {email}
                  </Text>
                </View>
              )}
              {phone && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Phone size={12} {...({ color: '#10b981' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {phone}
                  </Text>
                </View>
              )}
            </View>
            {/* Address line if present */}
            {address && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                <MapPin size={12} {...({ color: '#e11d48' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
                  {address}
                </Text>
              </View>
            )}
          </View>
        )}
        {/* Reason and notes */}
        {!!appointmentP.reasonForVisit && (
          <View style={{ backgroundColor: '#fffbeb', borderRadius: 8, padding: 11, marginBottom: 4, borderColor: '#fef3c7', borderWidth: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MessageCircle size={14} {...({ color: '#d97706' } as any)} style={{ marginRight: 4 }} />
              <Text style={{ fontSize: 13, color: '#d97706', fontStyle: 'italic', fontWeight: '600', letterSpacing: 0.1, fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui' }}>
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
    
    // Robust resolution for patient fields
    const pFN = patient?.firstName || (patient as any)?.first_name || (staffAppointment as any)?.patientFirstName || (staffAppointment as any)?.patient_first_name || (staffAppointment as any)?.firstName || '';
    const pLN = patient?.lastName || (patient as any)?.last_name || (staffAppointment as any)?.patientLastName || (staffAppointment as any)?.patient_last_name || (staffAppointment as any)?.lastName || '';
    const patientFullName = `${pFN} ${pLN}`.trim() || 'Patient';

    const email = patient?.email || (patient as any)?.patient_email || (staffAppointment as any)?.email || (staffAppointment as any)?.patientEmail || (staffAppointment as any)?.patient_email;
    const phone = patient?.phoneNumber || (patient as any)?.phone_number || (patient as any)?.phone || (staffAppointment as any)?.phoneNumber || (staffAppointment as any)?.patientPhone || (staffAppointment as any)?.patient_phone_number;
    const dob = patient?.dateOfBirth || (patient as any)?.date_of_birth || (staffAppointment as any)?.dateOfBirth || (staffAppointment as any)?.patientDateOfBirth || (staffAppointment as any)?.patient_date_of_birth;
    const gender = patient?.gender || (patient as any)?.patient_gender || (staffAppointment as any)?.gender || (staffAppointment as any)?.patientGender || (staffAppointment as any)?.patient_gender;
    const address = patient?.address || (patient as any)?.patient_address || (staffAppointment as any)?.address || (staffAppointment as any)?.patientAddress || (staffAppointment as any)?.patient_address;

    // Robust name resolution for doctor
    const dFN = staffAppointment.doctor?.firstName || (staffAppointment.doctor as any)?.first_name || '';
    const dLN = staffAppointment.doctor?.lastName || (staffAppointment.doctor as any)?.last_name || '';
    const doctorFullName = `Dr. ${dFN} ${dLN}`.trim() || 'Doctor';

    const relationship = patient?.relationshipToUser || (patient as any)?.relationship_to_user || '';
    const isSelf = !relationship || relationship.toUpperCase() === 'SELF';
    const relationshipLabel = isSelf ? 'Self' : getRelationshipLabel(relationship);
    const reason = staffAppointment.reasonForVisit;
    const doctorSpecialization = staffAppointment.doctor?.specialization;
    const statusInfo = getStatusInfo(staffAppointment.status);

    const age = dob ? calculateAge(dob) : null;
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
            marginHorizontal: Platform.OS === 'web' ? 0 : 12,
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
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
              <Text style={{
                fontSize: 16,
                color: '#000000',
                marginBottom: 0,
                fontWeight: '700',
                letterSpacing: 0.2,
                fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
                flex: 1,
                minWidth: 120,
              }}>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={14} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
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
            marginVertical: 2,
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
            <User size={16} {...({ color: '#0284c7' } as any)} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 15,
              color: '#000000',
              fontWeight: '700',
              letterSpacing: 0.1,
              fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui'
            }}>
              {patientFullName}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 0 }}>
            {age && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Cake size={14} {...({ color: '#f97316' } as any)} style={{ marginRight: 4 }} />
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
                <Users size={14} {...({ color: '#8b5cf6' } as any)} style={{ marginRight: 4 }} />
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
                <Baby size={12} {...({ color: '#14b8a6' } as any)} style={{ marginRight: 4 }} />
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
                <Mail size={12} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1 }}>
                  {email}
                </Text>
              </View>
            )}
            {phone && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Phone size={12} {...({ color: '#10b981' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500', letterSpacing: 0.1 }}>
                  {phone}
                </Text>
              </View>
            )}
          </View>
          {/* Address line if present */}
          {address && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
              <MapPin size={12} {...({ color: '#e11d48' } as any)} style={{ marginRight: 4 }} />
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
            backgroundColor: '#fffbeb',
            borderRadius: 8,
            padding: 11,
            marginBottom: 4,
            borderColor: '#fef3c7',
            borderWidth: 1
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MessageCircle size={14} {...({ color: '#d97706' } as any)} style={{ marginRight: 4 }} />
              <Text style={{
                fontSize: 13,
                color: '#d97706',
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
            marginHorizontal: Platform.OS === 'web' ? 0 : 12,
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
                <Mail size={12} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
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
            <Calendar size={14} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 6 }} />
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
          backgroundColor: '#f0f9ff',
          padding: 12,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: '#bae6fd'
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <User size={14} {...({ color: '#0284c7' } as any)} style={{ marginRight: 6 }} />
            <Text style={{
              fontSize: 12,
              color: '#0284c7',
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
                <Cake size={14} {...({ color: '#f97316' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 2 }}>Age:</Text>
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
                <Users size={14} {...({ color: '#8b5cf6' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 2 }}>Gender:</Text>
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
                <Baby size={14} {...({ color: '#14b8a6' } as any)} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 13, color: '#64748b', marginRight: 2 }}>Rel:</Text>
                <Text style={{ fontSize: 13, color: '#0f172a', fontWeight: '600' }}>
                  {relationshipLabel}
                </Text>
              </View>
            )}
          </View>
          {/* Contact info row */}
          {(email || phone) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#e0f2fe' }}>
              {email && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Mail size={12} {...({ color: '#3b82f6' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {email}
                  </Text>
                </View>
              )}
              {phone && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Phone size={12} {...({ color: '#10b981' } as any)} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '500' }}>
                    {phone}
                  </Text>
                </View>
              )}
            </View>
          )}
          {/* Address line if present */}
            {address && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <MapPin size={12} {...({ color: '#e11d48' } as any)} style={{ marginRight: 4 }} />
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
            backgroundColor: '#fffbeb',
            borderRadius: 12,
            padding: 12,
            marginBottom: 8,
            borderColor: '#fef3c7',
            borderWidth: 1
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <MessageCircle size={14} {...({ color: '#d97706' } as any)} style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 12,
                color: '#d97706',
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
    width: 'auto',
    marginHorizontal: 10,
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
  staffAppointmentContainer: {
    padding: 2,
  },
  staffAppointmentMainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  staffExtraInfoContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#6B7280',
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
