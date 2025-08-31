import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ActionBar({ onNext, loading }: { onNext: () => void; loading: boolean }) {
  return (
    <View style={styles.actionBar}>
      <Text style={styles.actionHint}>Advance to next patient when ready</Text>
      <Text onPress={onNext} style={[styles.actionBtn, loading && styles.actionBtnDisabled]}>
        {loading ? 'Advancing…' : 'Next Patient'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBar: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: '#ffffff', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb' },
  actionHint: { color: '#64748b', marginBottom: 8 },
  actionBtn: { textAlign: 'center', backgroundColor: '#3b82f6', color: '#ffffff', fontWeight: '800', paddingVertical: 12, borderRadius: 10 },
  actionBtnDisabled: { opacity: 0.6 },
});


