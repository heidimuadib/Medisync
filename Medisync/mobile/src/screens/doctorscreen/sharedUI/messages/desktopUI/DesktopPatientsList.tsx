import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import type { Patient } from '../../../sharedLogic/messages/useDoctorMessagesData';

type Props = {
  patients: Patient[];
  selectedId?: string | null;
  onSelect: (p: Patient) => void;
};

export default function DesktopPatientsList({ patients, selectedId, onSelect }: Props) {
  if (!patients || patients.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>👥</Text>
        <Text style={styles.emptyTitle}>No Patients Found</Text>
        <Text style={styles.emptySubtitle}>You don't have any patients yet</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.patientsList}>
      {patients.map((patient) => (
        <TouchableOpacity
          key={patient.id}
          style={[styles.patientItem, selectedId === patient.id && styles.selectedPatientItem]}
          onPress={() => onSelect(patient)}
        >
          <View style={styles.patientAvatar}>
            <Text style={styles.avatarText}>
              {patient.first_name.charAt(0)}{patient.last_name.charAt(0)}
            </Text>
          </View>
          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patient.first_name} {patient.last_name}</Text>
            <Text style={styles.lastMessage} numberOfLines={1}>{patient.lastMessage}</Text>
            <Text style={styles.lastMessageTime}>{patient.lastMessageTime || 'No recent activity'}</Text>
            {selectedId === patient.id ? <Text style={styles.selectedPatientText}>← Continue chat</Text> : null}
          </View>
          <View style={styles.patientStatus}>
            {patient.unreadCount > 0 && (
              <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{patient.unreadCount}</Text></View>
            )}
            <View style={[styles.onlineIndicator, { backgroundColor: patient.isOnline ? '#27ae60' : '#95a5a6' }]} />
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  patientsList: { flex: 1 },
  patientItem: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: 'white', borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  selectedPatientItem: { borderColor: '#3b82f6', borderWidth: 2, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },
  selectedPatientText: { fontSize: 14, color: '#3b82f6', marginTop: 8 },
  patientAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { color: 'white', fontWeight: '600', fontSize: 16 },
  patientInfo: { flex: 1 },
  patientName: { fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 },
  lastMessage: { fontSize: 14, color: '#64748b', marginBottom: 4 },
  lastMessageTime: { fontSize: 12, color: '#94a3b8' },
  patientStatus: { alignItems: 'flex-end' },
  unreadBadge: { backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  unreadCount: { color: 'white', fontSize: 10, fontWeight: '600' },
  onlineIndicator: { width: 12, height: 12, borderRadius: 6 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 64, marginBottom: 16, opacity: 0.5 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: '#64748b', marginBottom: 8 },
  emptySubtitle: { fontSize: 16, color: '#94a3b8', textAlign: 'center', lineHeight: 24 },
});


