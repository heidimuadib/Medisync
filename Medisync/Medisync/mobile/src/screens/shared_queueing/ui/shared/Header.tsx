import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface HeaderProps {
  title?: string;
  showDateTime?: boolean;
}

export default function Header({ title = 'Queueing', showDateTime = true }: HeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={styles.leftTitle}>Queueing</Text>
      <Text style={styles.rightTitle}>Quick • Reliable • Secure</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 16,
  },
  leftTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
  },
  rightTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#3b82f6',
  },
});

