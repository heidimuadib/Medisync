import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BaseAppointment, UserRole, AppointmentStatus } from '../../types/appointment.types';
import { appointmentTheme, getStatusColor, getRoleTheme, commonStyles } from '../../theme';
import { canPerformAction, AppointmentAction } from '../../permissions/rolePermissions';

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
    const appointmentDate = new Date(date);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    return { dateStr };
  };

  const { dateStr } = formatDate(appointment.appointmentDate);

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

  // Platform-specific styles like the original
  const getPlatformStyles = () => {
    const baseStyles = {
      card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 4,
        marginHorizontal: Platform.OS === 'web' ? 0 : 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      compactCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        marginVertical: 2,
        marginHorizontal: Platform.OS === 'web' ? 0 : 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      detailedCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginVertical: 8,
        marginHorizontal: Platform.OS === 'web' ? 0 : 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#E5E7EB',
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
          const fn = patientAppointment?.doctor?.first_name || patientAppointment?.doctor_first_name || patientAppointment?.doctorName || '';
          const ln = patientAppointment?.doctor?.last_name || patientAppointment?.doctor_last_name || '';
          const combined = `${fn} ${ln}`.trim();
          return combined || 'Doctor';
        })();
        
        const initials = (() => {
          const parts = doctorName.split(' ').filter(Boolean);
          const first = parts[0]?.[0] || '';
          const last = parts[1]?.[0] || '';
          return (first + last).toUpperCase() || 'DR';
        })();

        return (
          <View style={styles.headerRow}>
            <View style={[styles.avatar, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>{doctorName}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaText}>🗓️ {dateStr}</Text>
              </View>
            </View>
            <View style={[styles.statusPill, { backgroundColor: statusInfo.bgColor, borderColor: statusInfo.color }]}>
              <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.text}</Text>
            </View>
          </View>
        );
        
      case UserRole.STAFF:
        const staffAppointment = appointment as any;
        return (
          <View style={styles.patientInfo}>
            <Text style={[styles.patientName, { fontSize: variant === 'compact' ? 16 : 18 }]}>
              {staffAppointment.patient?.firstName} {staffAppointment.patient?.lastName}
            </Text>
            {variant !== 'compact' && (
              <Text style={styles.patientEmail}>
                with Dr. {staffAppointment.doctor?.firstName} {staffAppointment.doctor?.lastName}
              </Text>
            )}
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
    // Use patient-specific layout
    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[styles.card, variant === 'compact' && styles.cardCompact]}
      >
        <View style={[styles.accentBar, { backgroundColor: statusInfo.color }]} />
        {renderAppointmentInfo()}
        
        <View style={styles.divider} />
        {appointment.reasonForVisit && (
          <View style={styles.reasonWrap}>
            <Text style={styles.reasonLabel}>Reason</Text>
            <Text style={styles.reasonText}>{appointment.reasonForVisit}</Text>
          </View>
        )}

        {renderActions()}
      </TouchableOpacity>
    );
  }

  // Use doctor/staff layout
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
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
    boxShadow: '0px 2px 16px rgba(0,0,0,0.08)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    position: 'relative',
    width: '92%',
    maxWidth: 320,
    alignSelf: 'center',
  },
  cardCompact: {
    padding: 12,
    borderRadius: 10,
    maxWidth: 300,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 16, 
    color: '#0F172A' 
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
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
    fontSize: 12 
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginLeft: 8,
  },
  statusText: { 
    fontSize: 12, 
    fontWeight: '600' 
  },
  divider: { 
    height: 1, 
    backgroundColor: '#F1F5F9', 
    marginVertical: 12 
  },
  reasonWrap: { 
    marginTop: 4 
  },
  reasonLabel: { 
    fontSize: 12, 
    color: '#6B7280', 
    marginBottom: 2 
  },
  reasonText: { 
    fontSize: 14, 
    color: '#374151', 
    lineHeight: 20 
  },
  footerRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryButtonText: { 
    color: '#FFFFFF', 
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  secondaryButtonText: { 
    color: '#374151', 
    fontWeight: '600',
    fontSize: 14,
  },
  ghostButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginLeft: 8,
    backgroundColor: '#FFFFFF',
  },
  ghostButtonText: { 
    color: '#111827', 
    fontWeight: '600',
    fontSize: 14,
  },
  chevron: { 
    color: '#9CA3AF', 
    fontSize: 28, 
    lineHeight: 28 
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
});

export default AppointmentCard;
