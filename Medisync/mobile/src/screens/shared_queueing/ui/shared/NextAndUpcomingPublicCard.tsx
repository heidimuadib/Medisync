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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⏭️</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Upcoming Queue</Text>
          <Text style={styles.subtitle}>Patients waiting ahead</Text>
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
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 8,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12,
  },
  iconContainer: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: '#EFF6FF', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: 12,
  },
  icon: { fontSize: 18 },
  titleContainer: { flex: 1 },
  title: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#111827', 
    marginBottom: 2,
  },
  subtitle: { 
    fontSize: 12, 
    color: '#6B7280', 
    fontWeight: '500' 
  },
  loadingWrap: { 
    alignItems: 'center', 
    paddingVertical: 12,
  },
  loadingText: { 
    marginTop: 8, 
    fontSize: 12, 
    color: '#6B7280', 
    fontWeight: '500' 
  },
  content: { 
    marginTop: 4,
  },
  queueInfo: { 
    backgroundColor: '#F9FAFB', 
    borderRadius: 8, 
    padding: 12, 
    borderWidth: 1, 
    borderColor: '#E5E7EB',
  },
  nextSection: { 
    marginBottom: 12, 
    paddingBottom: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: '#E5E7EB' 
  },
  upcomingSection: {},
  sectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: 8 
  },
  sectionTitle: { 
    fontSize: 13, 
    fontWeight: '600', 
    color: '#374151',
  },
  nextPatientInfo: { 
    flexDirection: 'row', 
    alignItems: 'baseline', 
    marginBottom: 8 
  },
  queueNumberLabel: { 
    fontSize: 12, 
    color: '#6B7280', 
    fontWeight: '500', 
    marginRight: 4 
  },
  queueNumber: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#3B82F6', 
    letterSpacing: -0.5 
  },
  statusIndicator: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  statusDot: { 
    width: 6, 
    height: 6, 
    borderRadius: 3, 
    backgroundColor: '#3B82F6', 
    marginRight: 6 
  },
  statusText: { 
    fontSize: 12, 
    color: '#3B82F6', 
    fontWeight: '500' 
  },
  scrollContent: { 
    paddingRight: 16 
  },
  queueItem: { 
    backgroundColor: '#FFFFFF', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 8, 
    marginRight: 8, 
    borderWidth: 1, 
    borderColor: '#E5E7EB', 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  moreItem: { 
    backgroundColor: '#F3F4F6', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 8, 
    marginRight: 8, 
    borderWidth: 1, 
    borderColor: '#D1D5DB', 
    alignItems: 'center', 
    justifyContent: 'center',
    minWidth: 40,
  },
  moreText: { 
    fontSize: 11, 
    fontWeight: '600', 
    color: '#6B7280' 
  },
  emptyStateContainer: { 
    backgroundColor: '#F9FAFB', 
    borderRadius: 8, 
    padding: 14, 
    borderWidth: 1, 
    borderColor: '#E5E7EB',
  },
  emptyState: { 
    alignItems: 'center', 
  },
  emptyIconContainer: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: '#EFF6FF', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 8 
  },
  emptyIcon: { 
    fontSize: 20 
  },
  emptyTitle: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#374151', 
    marginBottom: 4 
  },
  emptyDescription: { 
    fontSize: 12, 
    color: '#6B7280', 
    textAlign: 'center', 
    lineHeight: 17 
  },
});


