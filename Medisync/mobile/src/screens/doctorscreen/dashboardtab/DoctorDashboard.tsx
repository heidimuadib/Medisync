import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function DoctorDashboard() {
  const navigation = useNavigation<any>();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Doctor Dashboard</Text>
      <View style={styles.cards}>
        <View style={styles.card}><Text style={styles.cardTitle}>Today's Schedule</Text><Text>0 appointments</Text></View>
        <View style={styles.card}><Text style={styles.cardTitle}>Queue</Text><Text>0 patients</Text></View>
        <View style={styles.card}><Text style={styles.cardTitle}>Quick Stats</Text><Text>0 consults</Text></View>
      </View>
      <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('Profile') as any}>
        <Text style={styles.profileText}>Go to Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 16 },
  cards: { flexDirection: 'row', gap: 12 },
  card: { flex: 1, backgroundColor: '#ffffff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontWeight: '700', marginBottom: 8, color: '#1e293b' },
  profileBtn: { marginTop: 20, backgroundColor: '#3b82f6', paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  profileText: { color: '#ffffff', fontWeight: '700' },
});


