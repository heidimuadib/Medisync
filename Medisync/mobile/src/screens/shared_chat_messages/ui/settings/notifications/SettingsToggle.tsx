import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';

interface Props {
  value: boolean;
  onToggle: () => void;
  label: string;
}

export default function SettingsToggle({ value, onToggle, label }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch value={value} onValueChange={onToggle} trackColor={{ true: '#3b82f6', false: '#e0e7ef' }} />
    </View>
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
});
