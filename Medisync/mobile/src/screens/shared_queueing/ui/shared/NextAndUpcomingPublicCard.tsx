import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, AccessibilityInfo, findNodeHandle, TouchableOpacity } from 'react-native';
import { Clock, Users, CheckCircle, Loader } from 'lucide-react-native';
import { queueService } from '../../services/queue.service';
import { MediSyncColors } from '../../theme';

/*
Global CSS animations for enhanced interactions (add to your global styles):

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes shimmer {
  0% { opacity: 0.5; }
  50% { opacity: 1; }
  100% { opacity: 0.5; }
}

@keyframes queueItemFocus {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

@keyframes fadeInUp {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}
*/

interface Props {
  doctorId: string; // prefer doctor user_id; fallback internal id
  loading?: boolean;
  error?: string | null;
  retryCount?: number;
  highContrast?: boolean;
  onQueueItemPress?: (queueNumber: string | number) => void;
}

// Error Boundary Component
class NextAndUpcomingCardErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error }> },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('NextAndUpcomingCard Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback || DefaultErrorFallback;
      return <FallbackComponent error={this.state.error!} />;
    }

    return this.props.children;
  }
}

const DefaultErrorFallback = ({ error }: { error: Error }) => (
  <View style={[styles.container, styles.errorContainer]}>
    <View style={styles.errorFallback}>
      <Text style={styles.errorFallbackTitle}>⚠️ Component Error</Text>
      <Text style={styles.errorFallbackText}>
        Unable to display queue status
      </Text>
    </View>
  </View>
);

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

const NextAndUpcomingCardComponent = React.memo(({
  doctorId,
  loading: externalLoading = false,
  error: externalError = null,
  retryCount = 0,
  highContrast = false,
  onQueueItemPress
}: Props) => {
  // Try to get cached data immediately (synchronous, no flicker)
  const cachedData = useMemo(() => getCachedData(doctorId), [doctorId]);

  const [loading, setLoading] = useState(!cachedData && !externalLoading); // Only show loading if no cache
  const [error, setError] = useState<string | null>(externalError);
  const [next, setNext] = useState<{ queueNumber: number | string } | null>(cachedData?.next || null);
  const [upcoming, setUpcoming] = useState<Array<{ queueNumber: number | string }>>(cachedData?.upcoming || []);

  // Memoized computed values for performance
  const cardState = useMemo(() => {
    if (externalLoading || loading) return 'loading';
    if (externalError || error) return 'error';
    if (next || (upcoming && upcoming.length > 0)) return 'active';
    return 'empty';
  }, [loading, externalLoading, error, externalError, next, upcoming]);

  const queueCount = useMemo(() => (next ? 1 : 0) + (upcoming?.length || 0), [next, upcoming]);

  const accessibilityLabel = useMemo(() => {
    switch (cardState) {
      case 'loading':
        return `Loading queue status for doctor ${doctorId}`;
      case 'error':
        return `Error loading queue status: ${error || externalError}`;
      case 'active':
        return `Queue status: ${queueCount} patients waiting. ${next ? `Next patient: ${next.queueNumber}` : ''} ${upcoming?.length ? `${upcoming.length} patients waiting` : ''}`;
      case 'empty':
        return 'Queue status: No patients waiting. All patients have been served.';
      default:
        return 'Doctor queue status card';
    }
  }, [cardState, doctorId, error, externalError, queueCount, next, upcoming]);

  // High contrast mode adjustments
  const themeColors = useMemo(() => {
    if (highContrast) {
      return {
        primary: '#FFFFFF',
        secondary: '#000000',
        accent: '#FFFF00',
        background: '#000000',
        text: '#FFFFFF',
        border: '#FFFFFF',
      };
    }
    return {
      primary: '#3B82F6', // Medical blue - professional and trustworthy
      secondary: '#64748B',
      accent: '#10B981', // Medical green - ready status
      background: '#FFFFFF',
      text: '#0F172A',
      border: 'rgba(59, 130, 246, 0.15)',
    };
  }, [highContrast]);

  // Accessibility announcements for state changes
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(accessibilityLabel);
    }
  }, [accessibilityLabel]);

  // Enhanced queue item press handler
  const handleQueueItemPress = useCallback((queueNumber: string | number) => {
    if (onQueueItemPress) {
      onQueueItemPress(queueNumber);
    }
  }, [onQueueItemPress]);
  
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
    <View
      style={[styles.container, highContrast && { borderColor: themeColors.border, borderWidth: 2 }]}
      accessible={true}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="text"
      accessibilityState={{
        busy: cardState === 'loading',
        disabled: cardState === 'error',
      }}
    >
      {/* Error State Overlay */}
      {(externalError || error) && retryCount > 0 && (
        <View style={[styles.errorOverlay, { backgroundColor: themeColors.primary }]}>
          <Text style={[styles.errorText, { color: '#FFFFFF' }]}>
            Connection issue • Retrying ({retryCount}/3)
          </Text>
        </View>
      )}

      {/* Gradient Overlay */}
      <View style={styles.gradientOverlay} />

      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.iconContainer, {
          backgroundColor: themeColors.primary,
          shadowColor: themeColors.primary
        }]}>
          <Loader size={16} {...({ color: '#FFFFFF' } as any)} />
        </View>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: themeColors.text }]}>
            Queue Status
          </Text>
          <Text style={[styles.subtitle, { color: themeColors.secondary }]}>
            {cardState === 'active' ? 'Patients waiting in line' :
             cardState === 'empty' ? 'No patients waiting' :
             cardState === 'loading' ? 'Loading queue status...' :
             'Unable to load queue status'}
          </Text>
        </View>
        {cardState === 'active' && (
          <View style={[styles.countBadge, {
            backgroundColor: themeColors.primary,
            shadowColor: themeColors.primary
          }]}>
            <Text style={[styles.countBadgeText, { color: '#FFFFFF' }]}>
              {queueCount}
            </Text>
          </View>
        )}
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
                </View>
                <Text style={styles.queueNumber}>{String(next?.queueNumber)}</Text>
                <View style={styles.statusIndicator}>
                  <Clock size={11} {...({ color: '#0EA5E9' } as any)} style={{ marginRight: 4 }} />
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
                accessible={true}
                accessibilityLabel={`Upcoming patients: ${upcoming.length} patients waiting`}
              >
                {displayUpcoming.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.queueItem, {
                      borderColor: themeColors.border,
                      shadowColor: themeColors.primary
                    }]}
                    onPress={() => handleQueueItemPress(item.queueNumber)}
                    accessible={true}
                    accessibilityLabel={`Patient ${item.queueNumber}, position ${idx + 2} in queue`}
                    accessibilityHint="Double tap to view patient details"
                    activeOpacity={0.8}
                    {...Platform.select({
                      web: {
                        tabIndex: 0,
                        onFocus: (e: any) => e.currentTarget.style.transform = 'scale(1.05)',
                        onBlur: (e: any) => e.currentTarget.style.transform = 'scale(1)',
                        onKeyDown: (e: any) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleQueueItemPress(item.queueNumber);
                          }
                        },
                      },
                    })}
                  >
                    <Text style={[styles.queueItemNumber, { color: themeColors.primary }]}>
                      {String(item.queueNumber)}
                    </Text>
                    <Text style={[styles.queueItemLabel, { color: themeColors.secondary }]}>
                      #{idx + 2}
                    </Text>
                  </TouchableOpacity>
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
                <CheckCircle size={20} {...({ color: '#10B981' } as any)} />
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

NextAndUpcomingCardComponent.displayName = 'NextAndUpcomingCardComponent';

// Main export with error boundary
function NextAndUpcomingPublicCard(props: Props) {
  return (
    <NextAndUpcomingCardErrorBoundary>
      <NextAndUpcomingCardComponent {...props} />
    </NextAndUpcomingCardErrorBoundary>
  );
}

NextAndUpcomingPublicCard.displayName = 'NextAndUpcomingPublicCard';

export default NextAndUpcomingPublicCard;

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 50%, #DBEAFE 100%)',
        backdropFilter: 'blur(20px) saturate(150%)',
        WebkitBackdropFilter: 'blur(20px) saturate(150%)',
        border: '1px solid rgba(59, 130, 246, 0.1)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 2px 12px rgba(59, 130, 246, 0.06), 0 1px 6px rgba(59, 130, 246, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        ':hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 4px 20px rgba(59, 130, 246, 0.1), 0 2px 12px rgba(59, 130, 246, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
          background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 45%, #DBEAFE 95%)',
        },
      },
    }),
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'transparent',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(96, 165, 250, 0.05) 25%, rgba(147, 197, 253, 0.03) 50%, transparent 100%)',
      },
    }),
  },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
    zIndex: 1,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 50%, #2563EB 100%)',
        boxShadow: '0 2px 10px rgba(59, 130, 246, 0.2), 0 0 0 2px rgba(59, 130, 246, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
        animation: 'pulse-glow 2s ease-in-out infinite',
      },
    }),
  },
  titleContainer: { 
    flex: 1 
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
    letterSpacing: -0.4,
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #2563EB 0%, #3B82F6 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },
  subtitle: { 
    fontSize: 11, 
    color: '#64748B', 
    fontWeight: '600',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  countBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    minWidth: 32,
    alignItems: 'center',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 50%, #2563EB 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 2px 8px rgba(59, 130, 246, 0.25), 0 0 0 2px rgba(59, 130, 246, 0.06)',
      },
    }),
  },
  countBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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
  // Error States
  errorOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    zIndex: 10,
  },
  errorText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 2,
  },
  errorFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  errorFallbackTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 4,
    textAlign: 'center',
  },
  errorFallbackText: {
    fontSize: 12,
    color: '#991B1B',
    textAlign: 'center',
    opacity: 0.8,
  },
  content: {
    marginTop: 2,
  },
  queueInfo: {
    backgroundColor: 'rgba(239, 246, 255, 0.5)',
    borderRadius: 14,
    padding: 10, 
    position: 'relative',
    zIndex: 1,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(239, 246, 255, 0.6) 0%, rgba(219, 234, 254, 0.4) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 2px 12px rgba(59, 130, 246, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
      },
    }),
  },
  nextSection: { 
    marginBottom: 12, 
    paddingBottom: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: 'rgba(59, 130, 246, 0.15)' 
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
    fontWeight: '700', 
    color: '#475569',
    letterSpacing: -0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  nextBadge: {
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      },
    }),
  },
  nextBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  nextPatientCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%)',
        border: '1px solid rgba(14, 165, 233, 0.12)',
        boxShadow: '0 2px 12px rgba(14, 165, 233, 0.08), 0 0 0 2px rgba(14, 165, 233, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      },
    }),
  },
  queueNumberContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center',
    marginBottom: 4 
  },
  queueNumberLabel: { 
    fontSize: 10, 
    color: '#64748B', 
    fontWeight: '700', 
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  queueNumber: { 
    fontSize: 36, 
    fontWeight: '900', 
    color: '#0EA5E9', 
    letterSpacing: -1.5,
    lineHeight: 40,
    marginVertical: 4,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #7DD3FC 0%, #38BDF8 25%, #0EA5E9 50%, #0284C7 75%, #0369A1 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        textShadow: '0 2px 10px rgba(14, 165, 233, 0.2)',
        filter: 'drop-shadow(0 0 5px rgba(14, 165, 233, 0.25))',
      },
    }),
  },
  statusIndicator: { 
    flexDirection: 'row', 
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  statusText: { 
    fontSize: 12, 
    color: '#0284C7', 
    fontWeight: '700',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  scrollContent: { 
    paddingRight: 16 
  },
  queueItem: { 
    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
    paddingHorizontal: 12, 
    paddingVertical: 10, 
    borderRadius: 12, 
    marginRight: 8, 
    alignItems: 'center',
    minWidth: 52,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)',
        border: '1px solid rgba(59, 130, 246, 0.1)',
        boxShadow: '0 1px 8px rgba(59, 130, 246, 0.08), 0 0 0 1px rgba(59, 130, 246, 0.04)',
        transition: 'all 0.2s ease',
      },
    }),
  },
  queueItemNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#3B82F6',
    marginBottom: 2,
    letterSpacing: -0.4,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  queueItemLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  moreItem: { 
    backgroundColor: '#F1F5F9', 
    paddingHorizontal: 14, 
    paddingVertical: 10, 
    borderRadius: 12, 
    marginRight: 10, 
    borderWidth: 1.5, 
    borderColor: '#CBD5E1', 
    alignItems: 'center', 
    justifyContent: 'center',
    minWidth: 56,
  },
  moreText: { 
    fontSize: 12, 
    fontWeight: '700', 
    color: '#64748B',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  emptyStateContainer: { 
    backgroundColor: 'rgba(239, 246, 255, 0.5)', 
    borderRadius: 14, 
    padding: 16, 
    position: 'relative',
    zIndex: 1,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(239, 246, 255, 0.6) 0%, rgba(219, 234, 254, 0.4) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 2px 12px rgba(59, 130, 246, 0.06)',
      },
    }),
  },
  emptyState: { 
    alignItems: 'center', 
  },
  emptyIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(236, 253, 245, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
        border: '1px solid rgba(16, 185, 129, 0.1)',
        boxShadow: '0 1px 8px rgba(16, 185, 129, 0.08)',
      },
    }),
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#047857',
    marginBottom: 4,
    letterSpacing: -0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  emptyDescription: { 
    fontSize: 12, 
    color: '#64748B', 
    textAlign: 'center', 
    lineHeight: 18,
    fontWeight: '500',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
});


