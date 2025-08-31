import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  onNext: () => void;
  onMarkFinished: () => void;
  loading: boolean;
  hasWaitingPatients: boolean;
  hasPatientInConsultation: boolean;
};

export default function ActionBar({ onNext, onMarkFinished, loading, hasWaitingPatients, hasPatientInConsultation }: Props) {
  const actionBarStyle = [
    styles.actionBar,
    Platform.OS === 'web' && styles.actionBarWeb
  ];

  return (
    <View style={actionBarStyle}>
      <View style={styles.actionContent}>
        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>Queue Control</Text>
          <Text style={styles.actionHint}>
            Manage your patient queue - call next patient or mark current consultation as finished
          </Text>
        </View>
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            onPress={onNext}
            style={[
              styles.actionButton,
              styles.primaryButton,
              (!hasWaitingPatients || loading) && styles.actionButtonDisabled
            ]}
            disabled={!hasWaitingPatients || loading}
            accessibilityRole="button"
          >
            <Text style={styles.actionButtonText}>
              {loading ? 'Processing...' : 'Call Next Patient'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={onMarkFinished}
            style={[
              styles.actionButton,
              styles.secondaryButton,
              (!hasPatientInConsultation || loading) && styles.actionButtonDisabled
            ]}
            disabled={!hasPatientInConsultation || loading}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>
              {loading ? 'Processing...' : 'Mark as Finished'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 24,
    paddingVertical: 20,
    zIndex: 100
  },
  actionBarWeb: {
    // Web-only: add extra padding or shadow if needed
    // boxShadow is not supported by React Native StyleSheet
  },
  actionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%'
  },
  actionInfo: {
    flex: 1,
    maxWidth: 400
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4
  },
  actionHint: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 140,
    alignItems: 'center'
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  secondaryButton: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  actionButtonWeb: {
    cursor: 'pointer'
  },
  actionButtonDisabled: {
    opacity: 0.6
  },
  actionButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16
  },
  secondaryButtonText: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 16
  }
});
