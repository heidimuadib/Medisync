import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function ActionBar({ onNext, loading }: { onNext: () => void; loading: boolean }) {
  return (
    <View style={styles.actionBar}>
      <View style={styles.actionContent}>
        <View style={styles.actionInfo}>
          <Text style={styles.actionTitle}>Queue Control</Text>
          <Text style={styles.actionHint}>
            Advance to the next patient when you're ready to start consultation
          </Text>
        </View>
        <TouchableOpacity
          onPress={onNext}
          style={[styles.actionButton, loading && styles.actionButtonDisabled]}
          disabled={loading}
        >
          <Text style={styles.actionButtonText}>
            {loading ? 'Advancing...' : 'Next Patient'}
          </Text>
        </TouchableOpacity>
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
    paddingVertical: 20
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
  actionButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 160,
    alignItems: 'center'
  },
  actionButtonDisabled: {
    backgroundColor: '#94a3b8'
  },
  actionButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16
  }
});
