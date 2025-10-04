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

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => onPress?.(appointment)}
      activeOpacity={0.7}
    >
      <Text style={styles.title}>Next Appointment</Text>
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
});

export default NextAppointmentCard;
