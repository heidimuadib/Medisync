import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { UseDALogicReturn } from './shared/useDALogic';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' } as any,
  header: { backgroundColor: '#2c3e50', paddingHorizontal: 16, paddingTop: 40, paddingBottom: 16 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', marginBottom: 4 },
  headerSubtitle: { fontSize: 14, color: '#dfe6e9' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', margin: 12, borderRadius: 10, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 8 },
  activeTab: { backgroundColor: '#3498db' },
  tabText: { fontSize: 14, fontWeight: '600' },
  activeTabText: { color: '#fff' },
  inactiveTabText: { color: '#7f8c8d' },
  content: { flex: 1, paddingHorizontal: 12 },
  appointmentCard: { backgroundColor: '#fff', padding: 14, borderRadius: 12, marginVertical: 8, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 3 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  timeText: { fontSize: 16, fontWeight: '700', color: '#2c3e50' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  patientText: { fontSize: 16, fontWeight: '600', color: '#2c3e50' },
  reasonText: { fontSize: 14, color: '#636e72', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 } as any,
  actionButton: { backgroundColor: '#3498db', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 10 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#2c3e50' },
  emptySub: { fontSize: 14, color: '#7f8c8d' },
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

export default function MobileUI({ loading, appointments, activeTab, setActiveTab, updateStatus, refresh }: Props) {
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

      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}>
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

