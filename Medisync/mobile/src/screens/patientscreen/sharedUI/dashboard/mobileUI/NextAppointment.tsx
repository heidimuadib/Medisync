import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type Props = {
  doctor?: string;
  date?: string;
  time?: string;
  onReschedule?: () => void;
  onView?: () => void;
};

export default function NextAppointment({ doctor, date, time, onReschedule, onView }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Next Appointment</Text>
      {doctor ? (
        <View style={styles.content}>
          <Text style={styles.line}>Doctor: <Text style={styles.value}>{doctor}</Text></Text>
          <Text style={styles.line}>Date: <Text style={styles.value}>{date}</Text></Text>
          <Text style={styles.line}>Time: <Text style={styles.value}>{time}</Text></Text>
          <View style={styles.actions}>
            <TouchableOpacity style={[styles.button, styles.secondary]} onPress={onReschedule}><Text style={styles.secondaryText}>Reschedule</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.primary]} onPress={onView}><Text style={styles.primaryText}>View Details</Text></TouchableOpacity>
          </View>
        </View>
      ) : (
        <Text style={styles.empty}>No upcoming appointment</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  title: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  content: {},
  line: { fontSize: 14, color: '#334155', marginVertical: 2 },
  value: { fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
  button: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, marginLeft: 8 },
  secondary: { backgroundColor: '#e2e8f0' },
  primary: { backgroundColor: '#3b82f6' },
  secondaryText: { color: '#0f172a', fontWeight: '700' },
  primaryText: { color: '#ffffff', fontWeight: '700' },
  empty: { color: '#64748b' },
});


