import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { title: string; subtitle?: string };

export default function DesktopHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#1e293b', marginBottom: 8 },
  headerSubtitle: { fontSize: 16, color: '#64748b' },
});


