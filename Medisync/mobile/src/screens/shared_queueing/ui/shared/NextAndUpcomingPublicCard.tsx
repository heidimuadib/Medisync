import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { queueService } from '../../services/queue.service';
import { MediSyncColors } from '../../theme';

interface Props {
  doctorId: string; // prefer doctor user_id; fallback internal id
}

// Module-level cache to prevent flickering - shared across component instances
interface CacheEntry {
  data: {
    next: { queueNumber: number | string } | null;
    upcoming: Array<{ queueNumber: number | string }>;
  };
  timestamp: number;
}

const CACHE_DURATION = 5000; // 5 seconds cache
const cache = new Map<string, CacheEntry>();

// Get cached data synchronously - prevents flicker
const getCachedData = (doctorId: string): { next: any; upcoming: any[] } | null => {
  const entry = cache.get(doctorId);
  if (entry && Date.now() - entry.timestamp < CACHE_DURATION) {
    return entry.data;
  }
  return null;
};

// Set cached data
const setCachedData = (doctorId: string, next: any, upcoming: any[]) => {
  cache.set(doctorId, {
    data: { next, upcoming },
    timestamp: Date.now(),
  });
};

// Export prefetch function for use in parent components
export const prefetchQueueData = async (doctorId: string): Promise<void> => {
  try {
    const currentDoctorId = String(doctorId);
    
    // Skip if we have fresh cache
    if (getCachedData(currentDoctorId)) {
      return;
    }
    
    const resp = await queueService.getDoctorQueueForPatients(currentDoctorId);
    
    let apiNext: any = null;
    let apiUpcoming: any[] = [];
    
    const respNext = (resp as any)?.next || null;
    const respUpcoming = (resp as any)?.upcoming || [];
    
    if (respNext || (respUpcoming && respUpcoming.length > 0)) {
      apiNext = respNext ? { queueNumber: respNext.queueNumber } : null;
      apiUpcoming = (respUpcoming || []).map((p:any)=>({ queueNumber: p.queueNumber }));
    } else {
      // Fallback derive from queue list
      const q = (resp as any)?.queue || [];
      const firstNonServing = q.find((p:any)=>p.status !== 'SERVING');
      const rest = q.filter((p:any)=>p.status !== 'SERVING' && p.id !== (firstNonServing && firstNonServing.id))
                    .map((p:any)=>({ queueNumber: p.queueNumber }));
      apiNext = firstNonServing ? { queueNumber: firstNonServing.queueNumber } : null;
      apiUpcoming = rest;
    }
    
    // Cache the data
    setCachedData(currentDoctorId, apiNext, apiUpcoming);
  } catch (error) {
    // Silent fail - component will handle loading
  }
};

const NextAndUpcomingPublicCard = React.memo(({ doctorId }: Props) => {
  // Try to get cached data immediately (synchronous, no flicker)
  const cachedData = useMemo(() => getCachedData(doctorId), [doctorId]);
  
  const [loading, setLoading] = useState(!cachedData); // Only show loading if no cache
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState<{ queueNumber: number | string } | null>(cachedData?.next || null);
  const [upcoming, setUpcoming] = useState<Array<{ queueNumber: number | string }>>(cachedData?.upcoming || []);
  
  // Track if we're currently loading to prevent duplicate requests
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    // Prevent duplicate concurrent loads
    if (loadingRef.current) return;
    
    const currentDoctorId = String(doctorId);
    
    try {
      loadingRef.current = true;
      
      // Only show loading if we don't have cached data
      if (!getCachedData(currentDoctorId)) {
        setLoading(true);
      }
      
      setError(null);
      const resp = await queueService.getDoctorQueueForPatients(currentDoctorId);
      
      let apiNext: any = null;
      let apiUpcoming: any[] = [];
      
      const respNext = (resp as any)?.next || null;
      const respUpcoming = (resp as any)?.upcoming || [];
      
      if (respNext || (respUpcoming && respUpcoming.length > 0)) {
        apiNext = respNext ? { queueNumber: respNext.queueNumber } : null;
        apiUpcoming = (respUpcoming || []).map((p:any)=>({ queueNumber: p.queueNumber }));
      } else {
        // Fallback derive from queue list
        const q = (resp as any)?.queue || [];
        const firstNonServing = q.find((p:any)=>p.status !== 'SERVING');
        const rest = q.filter((p:any)=>p.status !== 'SERVING' && p.id !== (firstNonServing && firstNonServing.id))
                      .map((p:any)=>({ queueNumber: p.queueNumber }));
        apiNext = firstNonServing ? { queueNumber: firstNonServing.queueNumber } : null;
        apiUpcoming = rest;
      }
      
      // Update cache and state atomically
      setCachedData(currentDoctorId, apiNext, apiUpcoming);
      setNext(apiNext);
      setUpcoming(apiUpcoming);
    } catch (e:any) {
      setError(e?.message || 'Failed to load queue');
      // Don't clear cache on error - keep showing old data
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [doctorId]);

  useEffect(() => {
    // If we have cached data, show it immediately and skip loading
    if (cachedData) {
      // Don't reload automatically - keep it stable
      return;
    }
    
    // Only load if we don't have cached data
    load();
  }, [load, cachedData, doctorId]);

  // Memoize computed values to prevent recalculations
  const hasNext = useMemo(() => !!next, [next]);
  const hasUpcoming = useMemo(() => upcoming && upcoming.length > 0, [upcoming]);
  const displayUpcoming = useMemo(() => hasUpcoming ? upcoming.slice(0,3) : [], [hasUpcoming, upcoming]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⏳</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Queue Status</Text>
          <Text style={styles.subtitle}>Patients waiting in line</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>
            {(hasNext ? 1 : 0) + (upcoming?.length || 0)}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={MediSyncColors.primary.main} />
          <Text style={styles.loadingText}>Loading queue status...</Text>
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
                <Text style={styles.sectionTitle}>Next in Line</Text>
                <View style={styles.nextBadge}>
                  <Text style={styles.nextBadgeText}>NEXT</Text>
                </View>
              </View>
              <View style={styles.nextPatientCard}>
                <View style={styles.queueNumberContainer}>
                  <Text style={styles.queueNumberLabel}>Queue #</Text>
                  <Text style={styles.queueNumber}>{String(next?.queueNumber)}</Text>
                </View>
                <View style={styles.statusIndicator}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>Ready to be called</Text>
                </View>
              </View>
            </View>
          )}

          {hasUpcoming && (
            <View style={styles.upcomingSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Waiting ({upcoming.length})</Text>
              </View>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                contentContainerStyle={styles.scrollContent}
              >
                {displayUpcoming.map((item, idx) => (
                  <View key={idx} style={styles.queueItem}>
                    <Text style={styles.queueItemNumber}>{String(item.queueNumber)}</Text>
                    <Text style={styles.queueItemLabel}>#{idx + 2}</Text>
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
              <Text style={styles.emptyIcon}>✅</Text>
            </View>
            <Text style={styles.emptyTitle}>No Queue Activity</Text>
            <Text style={styles.emptyDescription}>All patients have been served</Text>
          </View>
        </View>
      )}
    </View>
  );
}, (prevProps, nextProps) => {
  // Only re-render if doctorId actually changed
  return prevProps.doctorId === nextProps.doctorId;
});

NextAndUpcomingPublicCard.displayName = 'NextAndUpcomingPublicCard';
export default NextAndUpcomingPublicCard;

const styles = StyleSheet.create({
  container: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 10,
    padding: 10,
    marginHorizontal: 8,
    marginBottom: 8,
    shadowColor: MediSyncColors.shadow.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 8,
  },
  iconContainer: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    backgroundColor: MediSyncColors.primary.main, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: 8,
    shadowColor: MediSyncColors.primary.main,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 1,
  },
  icon: { 
    fontSize: 14,
    color: MediSyncColors.neutral.white,
  },
  titleContainer: { 
    flex: 1 
  },
  title: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: MediSyncColors.neutral.gray900, 
    marginBottom: 2,
  },
  subtitle: { 
    fontSize: 11, 
    color: MediSyncColors.neutral.gray500, 
    fontWeight: '500' 
  },
  countBadge: {
    backgroundColor: MediSyncColors.primary.main,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: MediSyncColors.neutral.white,
  },
  loadingWrap: { 
    alignItems: 'center', 
    paddingVertical: 12,
  },
  loadingText: { 
    marginTop: 6, 
    fontSize: 12, 
    color: MediSyncColors.neutral.gray500, 
    fontWeight: '500' 
  },
  content: { 
    marginTop: 2,
  },
  queueInfo: { 
    backgroundColor: MediSyncColors.neutral.gray100, 
    borderRadius: 8, 
    padding: 10, 
    borderWidth: 1, 
    borderColor: MediSyncColors.border.light,
  },
  nextSection: { 
    marginBottom: 10, 
    paddingBottom: 10, 
    borderBottomWidth: 1, 
    borderBottomColor: MediSyncColors.border.light 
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
    color: MediSyncColors.neutral.gray700,
  },
  nextBadge: {
    backgroundColor: MediSyncColors.status.warning,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nextBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: MediSyncColors.neutral.white,
    letterSpacing: 0.5,
  },
  nextPatientCard: {
    backgroundColor: MediSyncColors.neutral.white,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    shadowColor: MediSyncColors.shadow.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  queueNumberContainer: { 
    flexDirection: 'row', 
    alignItems: 'baseline', 
    marginBottom: 8 
  },
  queueNumberLabel: { 
    fontSize: 11, 
    color: MediSyncColors.neutral.gray500, 
    fontWeight: '600', 
    marginRight: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  queueNumber: { 
    fontSize: 20, 
    fontWeight: '800', 
    color: MediSyncColors.primary.main, 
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
    backgroundColor: MediSyncColors.primary.main, 
    marginRight: 6 
  },
  statusText: { 
    fontSize: 12, 
    color: MediSyncColors.primary.main, 
    fontWeight: '600' 
  },
  scrollContent: { 
    paddingRight: 16 
  },
  queueItem: { 
    backgroundColor: MediSyncColors.neutral.white, 
    paddingHorizontal: 10, 
    paddingVertical: 8, 
    borderRadius: 8, 
    marginRight: 6, 
    borderWidth: 1, 
    borderColor: MediSyncColors.border.light, 
    alignItems: 'center',
    minWidth: 48,
    shadowColor: MediSyncColors.shadow.secondary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  queueItemNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: MediSyncColors.neutral.gray700,
    marginBottom: 1,
  },
  queueItemLabel: {
    fontSize: 9,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '500',
  },
  moreItem: { 
    backgroundColor: MediSyncColors.neutral.gray200, 
    paddingHorizontal: 10, 
    paddingVertical: 8, 
    borderRadius: 8, 
    marginRight: 6, 
    borderWidth: 1, 
    borderColor: MediSyncColors.border.medium, 
    alignItems: 'center', 
    justifyContent: 'center',
    minWidth: 40,
  },
  moreText: { 
    fontSize: 10, 
    fontWeight: '600', 
    color: MediSyncColors.neutral.gray600 
  },
  emptyStateContainer: { 
    backgroundColor: MediSyncColors.neutral.gray100, 
    borderRadius: 10, 
    padding: 14, 
    borderWidth: 1, 
    borderColor: MediSyncColors.border.light,
  },
  emptyState: { 
    alignItems: 'center', 
  },
  emptyIconContainer: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: MediSyncColors.status.success, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 8 
  },
  emptyIcon: { 
    fontSize: 16,
    color: MediSyncColors.neutral.white,
  },
  emptyTitle: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: MediSyncColors.neutral.gray700, 
    marginBottom: 4 
  },
  emptyDescription: { 
    fontSize: 11, 
    color: MediSyncColors.neutral.gray500, 
    textAlign: 'center', 
    lineHeight: 14 
  },
});


