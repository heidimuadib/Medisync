import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DoctorAppointment } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';

interface NextAppointmentCardProps {
  appointment: DoctorAppointment | null;
  onPress?: (appointment: DoctorAppointment) => void;
  onReschedule?: (appointment: DoctorAppointment) => void;
  loading?: boolean;
}

const NextAppointmentCard: React.FC<NextAppointmentCardProps> = ({
  appointment,
  onPress,
  onReschedule,
  loading = false
}) => {
  if (loading) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Next Appointment</Text>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (!appointment) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Next Appointment</Text>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No upcoming appointments</Text>
        </View>
      </View>
    );
  }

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
  
  // Check if this is a dependent patient
  const isDependentPatient = appointment.patient?.relationshipToUser && appointment.patient.relationshipToUser !== 'SELF';
  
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

  const getRelationshipLabel = (relationship: string): string => {
    if (!relationship || relationship === 'SELF') return 'Self';
    return relationship.charAt(0).toUpperCase() + relationship.slice(1).toLowerCase();
  };

  return (
    <TouchableOpacity 
      style={[styles.card, isDependentPatient && styles.dependentCard]} 
      onPress={() => onPress?.(appointment)}
      activeOpacity={0.7}
    >
      <Text style={styles.title}>Next Appointment</Text>
      
      {/* Enhanced Patient Information for Dependent Patients */}
      {isDependentPatient && (
        <View style={styles.dependentHeader}>
          <View style={styles.dependentInfoRow}>
            <Text style={styles.dependentLabel}>👶 For:</Text>
            <Text style={styles.dependentValue}>
              {appointment.patient.firstName} {appointment.patient.lastName} ({getRelationshipLabel(appointment.patient.relationshipToUser)}, {calculateAge(appointment.patient.dateOfBirth || '')})
            </Text>
          </View>
          <View style={styles.dependentInfoRow}>
            <Text style={styles.dependentLabel}>👤 Managed by:</Text>
            <Text style={styles.dependentValue}>
              {appointment.patient.primaryUserFirstName && appointment.patient.primaryUserLastName
                ? `${appointment.patient.primaryUserFirstName} ${appointment.patient.primaryUserLastName}`
                : 'Primary Account Holder'
              }
            </Text>
          </View>
          {appointment.patient.gender && (
            <View style={styles.dependentInfoRow}>
              <Text style={styles.dependentLabel}>⚥ Gender:</Text>
              <Text style={styles.dependentValue}>
                {appointment.patient.gender.charAt(0).toUpperCase() + appointment.patient.gender.slice(1).toLowerCase()}
              </Text>
            </View>
          )}
        </View>
      )}
      
      <View style={styles.content}>
        <Text style={styles.line}>
          Patient: <Text style={styles.value}>
            {appointment.patient.firstName} {appointment.patient.lastName}
          </Text>
        </Text>
        <Text style={styles.line}>
          Date: <Text style={styles.value}>{dateStr}</Text>
        </Text>
        {appointment.reasonForVisit && (
          <Text style={styles.line}>
            Reason: <Text style={styles.value}>{appointment.reasonForVisit}</Text>
          </Text>
        )}
        <Text style={styles.line}>
          Status: <Text style={[styles.value, styles.status]}>
            {appointment.status}
          </Text>
        </Text>
      </View>
      
      {onReschedule && (
        <TouchableOpacity 
          style={styles.rescheduleButton}
          onPress={() => onReschedule(appointment)}
        >
          <Text style={styles.rescheduleButtonText}>Reschedule</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.lg,
    marginBottom: appointmentTheme.spacing.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: appointmentTheme.typography.h3.fontSize,
    fontWeight: appointmentTheme.typography.h3.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.md,
  },
  content: {
    marginBottom: appointmentTheme.spacing.md,
  },
  line: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  value: {
    color: appointmentTheme.colors.text.primary,
    fontWeight: appointmentTheme.typography.body.fontWeight,
  },
  status: {
    color: appointmentTheme.colors.primary,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  loadingText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  emptyText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    fontStyle: 'italic',
  },
  rescheduleButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
  },
  rescheduleButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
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
});

export default NextAppointmentCard;
