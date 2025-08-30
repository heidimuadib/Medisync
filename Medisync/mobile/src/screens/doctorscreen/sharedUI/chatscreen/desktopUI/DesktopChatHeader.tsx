import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  title?: string;
  onBack?: () => void;
  onRefresh?: () => void;
};

export default function DesktopChatHeader({ title = 'Patient Chat', onBack, onRefresh }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {onBack ? (
          <TouchableOpacity
            style={[styles.backButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
            onPress={onBack}
          >
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      <TouchableOpacity
        style={[styles.refreshButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
        onPress={onRefresh}
      >
        <Text style={styles.refreshIcon}>🔄</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: '#3b82f6', padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  left: { flexDirection: 'row', alignItems: 'center' },
  title: { marginLeft: 8, fontSize: 24, fontWeight: '600', color: '#ffffff' },
  backButton: { padding: 8, borderRadius: 4 },
  backText: { fontSize: 16, color: '#ffffff', fontWeight: '600' },
  refreshButton: { padding: 8, borderRadius: 4 },
  refreshIcon: { fontSize: 20, color: '#ffffff' },
});


