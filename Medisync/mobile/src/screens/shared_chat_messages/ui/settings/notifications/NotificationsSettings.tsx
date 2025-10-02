import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';

interface Props {
  enabled: boolean;
  onToggle: () => void;
}

export default function NotificationsSettings({ enabled, onToggle }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Notifications</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Enable notifications</Text>
        <Switch value={enabled} onValueChange={onToggle} trackColor={{ true: '#3b82f6', false: '#e0e7ef' }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 12,
    padding: 18,
    margin: 8,
  },
  title: {
    color: '#0f172a',
    fontWeight: '800',
    fontSize: 18,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  label: {
    color: '#64748b',
    fontSize: 15,
  },
});
