import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { DoctorPicker } from '../shared';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';

interface StepDoctorProps {
  selectedDoctor: Doctor | null;
  onSelect: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
  doctors?: Doctor[];
  loading?: boolean;
  error?: string | null;
  refresh?: () => void;
}

const StepDoctor: React.FC<StepDoctorProps> = ({
  selectedDoctor,
  onSelect,
  onViewDoctor,
  doctors,
  loading,
  error,
  refresh
}) => {
  const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={[
        styles.wrapper,
        isWeb && {
          maxWidth: 1510,
          width: '100%',
          alignSelf: 'center',
          marginTop: 32,
          marginBottom: 32,
        },
      ]}>
        <View style={styles.header}>
          <Text style={styles.title}>Select a Doctor</Text>
          <Text style={styles.subtitle}>Choose your preferred healthcare provider</Text>
        </View>

        <DoctorPicker
          selectedDoctor={selectedDoctor}
          onSelect={onSelect}
          onViewDoctor={onViewDoctor}
          doctors={doctors || []}
          loading={loading || false}
          error={error || undefined}
          refresh={refresh || (() => {})}
        />

        {onViewDoctor && selectedDoctor && (
          <TouchableOpacity
            style={styles.viewDoctorButton}
            onPress={() => onViewDoctor(selectedDoctor)}
          >
            <Text style={styles.viewDoctorButtonText}>View Doctor Details</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  contentContainer: {
    padding: appointmentTheme.spacing.lg,
  },
  wrapper: {
    width: '100%',
  },
  header: {
    marginBottom: appointmentTheme.spacing.xl,
  },
  title: {
    fontSize: appointmentTheme.typography.h2.fontSize,
    fontWeight: appointmentTheme.typography.h2.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.sm,
  },
  subtitle: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  viewDoctorButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: appointmentTheme.spacing.lg,
  },
  viewDoctorButtonText: {
    color: appointmentTheme.colors.primary,
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
});

export default StepDoctor;
