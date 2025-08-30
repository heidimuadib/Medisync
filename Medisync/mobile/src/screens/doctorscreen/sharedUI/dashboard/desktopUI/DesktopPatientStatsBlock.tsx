import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { activePatients: number; recentActivity: string[] };

export default function DesktopPatientStatsBlock({ activePatients, recentActivity }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Patient Stats</Text>
      <View style={styles.row}><Text style={styles.label}>Active Patients</Text><Text style={styles.value}>{activePatients}</Text></View>
      <View style={{ marginTop: 8 }}>
        {recentActivity.length ? recentActivity.map((a, i) => (
          <Text key={i} style={styles.activity}>• {a}</Text>
        )) : <Text style={styles.empty}>No recent activity</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: '#ffffff', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  title: { fontWeight: '700', marginBottom: 12, color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label: { color: '#64748b' },
  value: { fontWeight: '700', color: '#0f172a' },
  activity: { color: '#334155', marginBottom: 4 },
  empty: { color: '#94a3b8' },
});


