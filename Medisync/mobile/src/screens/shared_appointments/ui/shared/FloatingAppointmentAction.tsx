import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useFloatingAppointmentAction } from '../../hooks/useFloatingAppointmentAction';
import { appointmentTheme } from '../../theme';

type Props = {
  onPress: () => void;
};

const FloatingAppointmentAction: React.FC<Props> = ({ onPress }) => {
  const { label, isFloating } = useFloatingAppointmentAction(onPress);

  const handlePress = () => {
    console.log('FloatingAppointmentAction button pressed!');
    onPress();
  };

  if (isFloating) {
    return (
      <View style={styles.fabContainer}>
        <TouchableOpacity onPress={handlePress} style={styles.fab} accessibilityLabel="Add New Appointment">
          <Text style={styles.fabText}>{label}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.barContainer}>
      <TouchableOpacity onPress={handlePress} style={styles.barButton} accessibilityLabel="Add New Appointment">
        <Text style={styles.barButtonText}>{label}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    alignItems: 'center' as const,
    zIndex: 100,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: appointmentTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  fabText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  barContainer: {
    padding: appointmentTheme.spacing.md,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  barButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
});

export default FloatingAppointmentAction;
