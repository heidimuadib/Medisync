import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DoctorAppointment, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme } from '../../theme';
import { canPerformAction, AppointmentAction } from '../../permissions/rolePermissions';

interface DoctorAppointmentCardProps {
  appointment: DoctorAppointment;
  onPress?: (appointment: DoctorAppointment) => void;
  onAction?: (action: string, appointment: DoctorAppointment) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

const DoctorAppointmentCard: React.FC<DoctorAppointmentCardProps> = ({
  appointment,
  onPress,
  onAction,
  showActions = true,
  variant = 'default',
}) => {
  const roleTheme = getRoleTheme('doctor');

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

  const getStatusColor = (status: string): string => {
    const statusColors: Record<string, string> = {
      SCHEDULED: appointmentTheme.colors.status.scheduled,
      COMPLETED: appointmentTheme.colors.status.completed,
      CANCELLED: appointmentTheme.colors.status.cancelled,
      NO_SHOW: appointmentTheme.colors.status.noShow,
      IN_PROGRESS: appointmentTheme.colors.status.inProgress,
      PENDING: appointmentTheme.colors.status.pending,
    };
    
    return statusColors[status] || appointmentTheme.colors.text.muted;
  };

  const getStatusLabel = (status: string): string => {
    const statusLabels: Record<string, string> = {
      SCHEDULED: 'Scheduled',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled',
      NO_SHOW: 'No Show',
      IN_PROGRESS: 'In Progress',
      PENDING: 'Pending',
    };
    
    return statusLabels[status] || 'Unknown';
  };

  const formatDateTime = (date: string, time: string): string => {
    const appointmentDateTime = new Date(`${date}T${time}`);
    return appointmentDateTime.toLocaleString();
  };

  const getAvailableActions = () => {
    if (!showActions) return [];

    const actions = [];
    
    switch (appointment.status) {
      case 'SCHEDULED':
        if (canPerformAction(UserRole.DOCTOR, AppointmentAction.START_CONSULTATION)) {
          actions.push({ 
            key: 'start', 
            label: 'Start Consultation', 
            color: roleTheme.primary,
            icon: '▶️'
          });
        }
        if (canPerformAction(UserRole.DOCTOR, AppointmentAction.MARK_NO_SHOW)) {
          actions.push({ 
            key: 'noShow', 
            label: 'Mark No-Show', 
            color: appointmentTheme.colors.actions.warning,
            icon: '❌'
          });
        }
        break;
        
      case 'IN_PROGRESS':
        if (canPerformAction(UserRole.DOCTOR, AppointmentAction.END_CONSULTATION)) {
          actions.push({ 
            key: 'end', 
            label: 'End Consultation', 
            color: appointmentTheme.colors.actions.success,
            icon: '⏹️'
          });
        }
        if (canPerformAction(UserRole.DOCTOR, AppointmentAction.ADD_NOTES)) {
          actions.push({ 
            key: 'notes', 
            label: 'Add Notes', 
            color: appointmentTheme.colors.actions.info,
            icon: '📝'
          });
        }
        break;
        
      case 'COMPLETED':
        if (canPerformAction(UserRole.DOCTOR, AppointmentAction.ADD_NOTES)) {
          actions.push({ 
            key: 'notes', 
            label: 'Add Notes', 
            color: appointmentTheme.colors.actions.info,
            icon: '📝'
          });
        }
        break;
    }
    
    return actions;
  };

  const renderActions = () => {
    const actions = getAvailableActions();
    
    if (actions.length === 0) return null;

    return (
      <View style={styles.actionsContainer}>
        {actions.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={[styles.actionButton, { backgroundColor: action.color }]}
            onPress={() => handleAction(action.key)}
          >
            <Text style={styles.actionIcon}>{action.icon}</Text>
            <Text style={styles.actionButtonText}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const getPatientAge = () => {
    if (!appointment.patient.dateOfBirth) return null;
    
    const today = new Date();
    const birthDate = new Date(appointment.patient.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: roleTheme.background },
        variant === 'compact' && styles.compactCard,
        variant === 'detailed' && styles.detailedCard,
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]} />
          <Text style={[styles.statusText, { color: getStatusColor(appointment.status) }]}>
            {getStatusLabel(appointment.status)}
          </Text>
        </View>
        
        {appointment.queueNumber && (
          <View style={styles.queueContainer}>
            <Text style={styles.queueText}>#{appointment.queueNumber}</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.patientInfo}>
          <Text style={[styles.patientName, { color: roleTheme.primary }]}>
            {appointment.patient.firstName} {appointment.patient.lastName}
          </Text>
          
          <View style={styles.patientDetails}>
            <Text style={styles.patientDetail}>
              📧 {appointment.patient.email}
            </Text>
            {appointment.patient.phoneNumber && (
              <Text style={styles.patientDetail}>
                📞 {appointment.patient.phoneNumber}
              </Text>
            )}
            {getPatientAge() && (
              <Text style={styles.patientDetail}>
                👤 Age: {getPatientAge()}
              </Text>
            )}
            {appointment.patient.gender && (
              <Text style={styles.patientDetail}>
                {appointment.patient.gender === 'MALE' ? '👨' : appointment.patient.gender === 'FEMALE' ? '👩' : '👤'} {appointment.patient.gender}
              </Text>
            )}
          </View>
        </View>
        
        <View style={styles.datetimeContainer}>
          <Text style={styles.datetimeLabel}>Appointment Time:</Text>
          <Text style={styles.datetimeText}>
            {formatDateTime(appointment.appointmentDate, appointment.appointmentTime)}
          </Text>
        </View>

        {appointment.reasonForVisit && (
          <View style={styles.reasonContainer}>
            <Text style={styles.reasonLabel}>Reason for Visit:</Text>
            <Text style={styles.reasonText}>{appointment.reasonForVisit}</Text>
          </View>
        )}

        {appointment.notes && variant === 'detailed' && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesLabel}>Notes:</Text>
            <Text style={styles.notesText}>{appointment.notes}</Text>
          </View>
        )}

        {appointment.checkInTime && (
          <View style={styles.checkInContainer}>
            <Text style={styles.checkInLabel}>Checked in at:</Text>
            <Text style={styles.checkInText}>{appointment.checkInTime}</Text>
          </View>
        )}

        {appointment.consultationStartTime && (
          <View style={styles.consultationContainer}>
            <Text style={styles.consultationLabel}>Consultation started:</Text>
            <Text style={styles.consultationText}>{appointment.consultationStartTime}</Text>
          </View>
        )}

        {renderActions()}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: appointmentTheme.colors.background.card,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.md,
    marginBottom: appointmentTheme.spacing.md,
    ...appointmentTheme.shadows.md,
  },
  compactCard: {
    padding: appointmentTheme.spacing.sm,
  },
  detailedCard: {
    padding: appointmentTheme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: appointmentTheme.spacing.xs,
  },
  statusText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  queueContainer: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: appointmentTheme.spacing.xs,
    borderRadius: appointmentTheme.borderRadius.sm,
  },
  queueText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.medium,
    color: appointmentTheme.colors.text.secondary,
  },
  content: {
    flex: 1,
  },
  patientInfo: {
    marginBottom: appointmentTheme.spacing.md,
  },
  patientName: {
    fontSize: appointmentTheme.typography.sizes.lg,
    fontWeight: appointmentTheme.typography.weights.semibold,
    marginBottom: appointmentTheme.spacing.sm,
  },
  patientDetails: {
    gap: appointmentTheme.spacing.xs,
  },
  patientDetail: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
  },
  datetimeContainer: {
    marginBottom: appointmentTheme.spacing.md,
    padding: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.md,
  },
  datetimeLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  datetimeText: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.medium,
    color: appointmentTheme.colors.text.primary,
  },
  reasonContainer: {
    marginBottom: appointmentTheme.spacing.md,
  },
  reasonLabel: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  reasonText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.primary,
  },
  notesContainer: {
    marginBottom: appointmentTheme.spacing.md,
  },
  notesLabel: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  notesText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.primary,
    fontStyle: 'italic',
  },
  checkInContainer: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  checkInLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
  },
  checkInText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.success,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  consultationContainer: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  consultationLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
  },
  consultationText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.status.inProgress,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: appointmentTheme.spacing.md,
    gap: appointmentTheme.spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.md,
    minWidth: 120,
    justifyContent: 'center',
  },
  actionIcon: {
    marginRight: appointmentTheme.spacing.xs,
    fontSize: appointmentTheme.typography.sizes.sm,
  },
  actionButtonText: {
    color: appointmentTheme.colors.text.inverse,
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
});

export default DoctorAppointmentCard;
