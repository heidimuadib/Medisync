import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';

interface Props {
  label: string;
  value?: string;
  onPress?: () => void;
}

export default function SettingsItem({ label, value, onPress }: Props) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {value && <Text style={styles.value}>{value}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(59,130,246,0.08)',
    paddingHorizontal: 8,
  },
  label: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  value: {
    color: '#64748b',
    fontSize: 15,
  },
});
