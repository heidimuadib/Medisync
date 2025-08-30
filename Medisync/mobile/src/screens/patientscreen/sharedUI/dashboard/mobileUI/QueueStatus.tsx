import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type Props = {
  joined?: boolean;
  doctor?: string;
  department?: string;
  queueNumber?: string;
  nowServing?: string;
  eta?: string;
  onJoin?: () => void;
  onView?: () => void;
};

export default function QueueStatus({ joined = false, doctor, department, queueNumber, nowServing, eta, onJoin, onView }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Queue Status</Text>
      {joined ? (
        <View>
          <Text style={styles.line}>Doctor/Dept: <Text style={styles.value}>{doctor || department || '-'}</Text></Text>
          <Text style={styles.line}>Your Number: <Text style={styles.value}>{queueNumber || '-'}</Text></Text>
          <Text style={styles.line}>Now Serving: <Text style={styles.value}>{nowServing || '-'}</Text></Text>
          <Text style={styles.line}>ETA: <Text style={styles.value}>{eta || '-'}</Text></Text>
          <TouchableOpacity style={styles.button} onPress={onView}><Text style={styles.buttonText}>View Details</Text></TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={[styles.button, styles.primary]} onPress={onJoin}>
          <Text style={[styles.buttonText, styles.primaryText]}>Join Queue</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  line: { fontSize: 14, color: '#334155', marginVertical: 2 },
  value: { fontWeight: '700' },
  button: { marginTop: 10, paddingVertical: 12, borderRadius: 10, backgroundColor: '#e2e8f0', alignItems: 'center' },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  primary: { backgroundColor: '#3b82f6' },
  primaryText: { color: '#ffffff' },
});


