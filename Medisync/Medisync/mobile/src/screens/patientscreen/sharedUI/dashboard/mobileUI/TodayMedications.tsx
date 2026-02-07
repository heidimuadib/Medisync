import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type Med = { id: string; name: string; time: string; status: 'taken' | 'upcoming' | 'missed' };

export default function TodayMedications({ meds = [] as Med[], onLogMedicine }: { meds?: Med[]; onLogMedicine?: () => void }) {
  const getIcon = (s: Med['status']) => (s === 'taken' ? '✓' : s === 'upcoming' ? '⏰' : '✖');
  const getColor = (s: Med['status']) => (s === 'taken' ? '#10b981' : s === 'upcoming' ? '#f59e0b' : '#ef4444');

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Today’s Medications</Text>
        <TouchableOpacity onPress={onLogMedicine}>
          <Text style={styles.action}>Log Medicine</Text>
        </TouchableOpacity>
      </View>
      {meds.length === 0 ? (
        <Text style={styles.empty}>No medications for today</Text>
      ) : (
        meds.map(m => (
          <View key={m.id} style={styles.row}>
            <Text style={[styles.statusIcon, { color: getColor(m.status) }]}>{getIcon(m.status)}</Text>
            <View style={styles.rowText}>
              <Text style={styles.medName}>{m.name}</Text>
              <Text style={styles.medTime}>{m.time}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  action: { fontSize: 14, color: '#3b82f6', fontWeight: '600' },
  empty: { color: '#64748b', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  statusIcon: { width: 22, textAlign: 'center', marginRight: 12, fontSize: 16 },
  rowText: { flex: 1 },
  medName: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
  medTime: { fontSize: 13, color: '#64748b', marginTop: 2 },
});


