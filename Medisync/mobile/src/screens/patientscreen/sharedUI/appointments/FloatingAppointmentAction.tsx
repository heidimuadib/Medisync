import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useFloatingAppointmentAction } from '../../sharedlogic/appointments/useFloatingAppointmentAction';

type Props = {
  onPress: () => void;
};

const FloatingAppointmentAction: React.FC<Props> = ({ onPress }) => {
  const { label, isFloating } = useFloatingAppointmentAction(onPress);

  if (isFloating) {
    return (
      <View style={styles.fabContainer}>
        <TouchableOpacity onPress={onPress} style={styles.fab} accessibilityLabel="Add New Appointment">
          <Text style={styles.fabText}>{label}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.barContainer}>
      <TouchableOpacity onPress={onPress} style={styles.barButton} accessibilityLabel="Add New Appointment">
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
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  barContainer: {
    position: 'absolute',
    top: 8,
    right: 16,
    zIndex: 100,
    alignItems: 'flex-end' as const,
  },
  barButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  barButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600' as const,
  },
});

export default FloatingAppointmentAction;
