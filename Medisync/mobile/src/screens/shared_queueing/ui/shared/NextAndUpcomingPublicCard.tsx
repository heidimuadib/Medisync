import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { queueService } from '../../services/queue.service';

interface Props {
  doctorId: string; // prefer doctor user_id; fallback internal id
}

export default function NextAndUpcomingPublicCard({ doctorId }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState<{ queueNumber: number | string } | null>(null);
  const [upcoming, setUpcoming] = useState<Array<{ queueNumber: number | string }>>([]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const resp = await queueService.getDoctorQueueForPatients(String(doctorId));
      const apiNext = (resp as any)?.next || null;
      const apiUpcoming = (resp as any)?.upcoming || [];
      if (apiNext || (apiUpcoming && apiUpcoming.length > 0)) {
        setNext(apiNext ? { queueNumber: apiNext.queueNumber } : null);
        setUpcoming((apiUpcoming || []).map((p:any)=>({ queueNumber: p.queueNumber })));
      } else {
        // Fallback derive from queue list
        const q = (resp as any)?.queue || [];
        const firstNonServing = q.find((p:any)=>p.status !== 'SERVING');
        const rest = q.filter((p:any)=>p.status !== 'SERVING' && p.id !== (firstNonServing && firstNonServing.id))
                      .map((p:any)=>({ queueNumber: p.queueNumber }));
        setNext(firstNonServing ? { queueNumber: firstNonServing.queueNumber } : null);
        setUpcoming(rest);
      }
    } catch (e:any) {
      setError(e?.message || 'Failed to load queue');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => { load(); }, [load]);

  const hasNext = !!next;
  const hasUpcoming = upcoming && upcoming.length > 0;
  const displayUpcoming = hasUpcoming ? upcoming.slice(0,4) : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⏭️</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Next & Upcoming</Text>
          <Text style={styles.subtitle}>Queue progression</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : error ? (
        <View style={styles.emptyStateContainer}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Unable to load</Text>
            <Text style={styles.emptyDescription}>{error}</Text>
          </View>
        </View>
      ) : (hasNext || hasUpcoming) ? (
        <View style={styles.queueInfo}>
          {hasNext && (
            <View style={styles.nextSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Next Patient</Text>
              </View>
              <View style={styles.nextPatientInfo}>
                <Text style={styles.queueNumberLabel}>Queue #</Text>
                <Text style={styles.queueNumber}>{String(next?.queueNumber)}</Text>
              </View>
              <View style={styles.statusIndicator}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Waiting in line</Text>
              </View>
            </View>
          )}

          {hasUpcoming && (
            <View style={styles.upcomingSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Upcoming ({upcoming.length})</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {displayUpcoming.map((item, idx) => (
                  <View key={idx} style={styles.queueItem}>
                    <Text style={styles.queueNumberLabel}>Q-</Text>
                    <Text style={styles.queueNumber}>{String(item.queueNumber)}</Text>
                  </View>
                ))}
                {upcoming.length > 4 && (
                  <View style={styles.moreItem}>
                    <Text style={styles.moreText}>+{upcoming.length - 4}</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.emptyStateContainer}>
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>📋</Text>
            </View>
            <Text style={styles.emptyTitle}>No Queue Activity</Text>
            <Text style={styles.emptyDescription}>No patients are waiting in queue</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconContainer: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f3e8ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  icon: { fontSize: 18 },
  titleContainer: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: '#1e293b', letterSpacing: -0.5, marginBottom: 2 },
  subtitle: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  loadingWrap: { alignItems: 'center', paddingVertical: 12 },
  loadingText: { marginTop: 8, fontSize: 12, color: '#64748b', fontWeight: '500' },
  content: { paddingLeft: 0 },
  queueInfo: { backgroundColor: '#faf5ff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e9d5ff' },
  nextSection: { marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#e9d5ff' },
  upcomingSection: {},
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#1e293b', letterSpacing: -0.3 },
  nextPatientInfo: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
  queueNumberLabel: { fontSize: 12, color: '#64748b', fontWeight: '600', marginRight: 6 },
  queueNumber: { fontSize: 20, fontWeight: '800', color: '#8b5cf6', letterSpacing: -1 },
  statusIndicator: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#8b5cf6', marginRight: 6 },
  statusText: { fontSize: 12, color: '#8b5cf6', fontWeight: '600' },
  scrollContent: { paddingRight: 16 },
  queueItem: { backgroundColor: '#f8fafc', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, marginRight: 6, borderWidth: 1, borderColor: '#e2e8f0', flexDirection: 'row', alignItems: 'center' },
  moreItem: { backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, marginRight: 6, borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 11, fontWeight: '600', color: '#64748b' },
  emptyStateContainer: { backgroundColor: '#faf5ff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e9d5ff' },
  emptyState: { alignItems: 'center', paddingVertical: 8 },
  emptyIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f3e8ff', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyIcon: { fontSize: 20 },
  emptyTitle: { fontSize: 14, fontWeight: '600', color: '#8b5cf6', marginBottom: 4, letterSpacing: -0.3 },
  emptyDescription: { fontSize: 12, color: '#a78bfa', textAlign: 'center', lineHeight: 16 },
});


