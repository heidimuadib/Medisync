import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { appointmentTheme } from '../../theme';

const StepSuccess: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.successIcon}>
        <Text style={styles.successEmoji}>✅</Text>
      </View>

      <Text style={styles.successTitle}>Appointment Booked</Text>
      <Text style={styles.successMessage}>
        You're all set! We'll send you reminders before your visit.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: appointmentTheme.spacing.xl,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: appointmentTheme.colors.status.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: appointmentTheme.spacing.lg,
  },
  successEmoji: {
    fontSize: 40,
  },
  successTitle: {
    fontSize: appointmentTheme.typography.h2.fontSize,
    fontWeight: appointmentTheme.typography.h2.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.md,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
    lineHeight: appointmentTheme.typography.body.lineHeight * 1.2,
  },
});

export default StepSuccess;
