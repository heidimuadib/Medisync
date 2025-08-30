import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = { nextConsultation?: string; onOpenCalendar: () => void };

export default function AppointmentsCalendarBlock({ nextConsultation, onOpenCalendar }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Appointments</Text>
      <Text style={styles.next}>{nextConsultation ? `Next: ${nextConsultation}` : 'No upcoming consultation'}</Text>
      <TouchableOpacity style={[styles.btn, Platform.OS === 'web' && { cursor: 'pointer' } as any]} onPress={onOpenCalendar}>
        <Text style={styles.btnText}>Open Calendar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginHorizontal: 12, marginBottom: 12 },
  title: { fontWeight: '700', marginBottom: 8, color: '#1e293b' },
  next: { marginBottom: 8, color: '#334155' },
  btn: { alignSelf: 'flex-start', backgroundColor: '#3b82f6', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  btnText: { color: '#ffffff', fontWeight: '700' },
});
