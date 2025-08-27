import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { UseDALogicReturn } from './shared/useDALogic';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' } as any,
  header: { backgroundColor: '#2c3e50', paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 6 },
  headerSubtitle: { fontSize: 16, color: '#dfe6e9' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 24, marginTop: 20, borderRadius: 12, padding: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 10 },
  activeTab: { backgroundColor: '#3498db' },
  tabText: { fontSize: 16, fontWeight: '600' },
  activeTabText: { color: '#fff' },
  inactiveTabText: { color: '#7f8c8d' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  appointmentCard: { backgroundColor: '#fff', padding: 18, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: '#ecf0f1' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  timeText: { fontSize: 18, fontWeight: '700', color: '#2c3e50' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  patientText: { fontSize: 18, fontWeight: '600', color: '#2c3e50' },
  reasonText: { fontSize: 15, color: '#636e72', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 } as any,
  actionButton: { backgroundColor: '#3498db', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#2c3e50' },
  emptySub: { fontSize: 15, color: '#7f8c8d' },
});

function statusColor(status: string) {
  switch (status) {
    case 'SCHEDULED':
      return '#3498db';
    case 'IN_PROGRESS':
      return '#f39c12';
    case 'COMPLETED':
      return '#27ae60';
    case 'CANCELLED':
      return '#e74c3c';
    default:
      return '#7f8c8d';
  }
}

type Props = Pick<UseDALogicReturn, 'loading' | 'appointments' | 'activeTab' | 'setActiveTab' | 'updateStatus' | 'refresh'>;

export default function DesktopUI({ loading, appointments, activeTab, setActiveTab, updateStatus }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Appointments</Text>
        <Text style={styles.headerSubtitle}>Today&apos;s schedule</Text>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tab, activeTab === 'today' && styles.activeTab]} onPress={() => setActiveTab('today')}>
          <Text style={[styles.tabText, activeTab === 'today' ? styles.activeTabText : styles.inactiveTabText]}>Today</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'queue' && styles.activeTab]} onPress={() => setActiveTab('queue')}>
          <Text style={[styles.tabText, activeTab === 'queue' ? styles.activeTabText : styles.inactiveTabText]}>Queue</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {appointments.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🗓️</Text>
            <Text style={styles.emptyText}>No appointments</Text>
            <Text style={styles.emptySub}>You have a free schedule</Text>
          </View>
        ) : (
          appointments.map(a => (
            <View key={a.id} style={styles.appointmentCard}>
              <View style={styles.headerRow}>
                <Text style={styles.timeText}>{a.appointmentTime}</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(a.status) }]}>
                  <Text style={styles.statusText}>{a.status}</Text>
                </View>
              </View>
              <Text style={styles.patientText}>{a.patientName}</Text>
              {!!a.reason && <Text style={styles.reasonText}>{a.reason}</Text>}

              <View style={styles.actionsRow}>
                {a.status === 'SCHEDULED' && (
                  <>
                    <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#f39c12' }]} onPress={() => updateStatus(a.id, 'IN_PROGRESS')}>
                      <Text style={styles.actionText}>Start</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#e74c3c' }]} onPress={() => updateStatus(a.id, 'CANCELLED')}>
                      <Text style={styles.actionText}>Cancel</Text>
                    </TouchableOpacity>
                  </>
                )}
                {a.status === 'IN_PROGRESS' && (
                  <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#27ae60' }]} onPress={() => updateStatus(a.id, 'COMPLETED')}>
                    <Text style={styles.actionText}>Complete</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

