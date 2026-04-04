import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, AccessibilityInfo, findNodeHandle, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Clock, Users, CheckCircle, Loader } from 'lucide-react-native';
import { queueService } from '../../services/queue.service';
import { GSYPharmaColors } from '../../theme';
import { useSocket } from '../../../../context/SocketContext';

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
  lastUpdate?: Date | number;
  containerStyle?: any;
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
export const prefetchQueueData = async (doctorId: string, force = false): Promise<void> => {
  try {
    const currentDoctorId = String(doctorId);

    // Skip if we have fresh cache unless forced
    if (!force && getCachedData(currentDoctorId)) {
      return;
    }

    const resp = await queueService.getDoctorQueueForPatients(currentDoctorId);

    let apiNext: any = null;
    let apiUpcoming: any[] = [];

    const respNext = (resp as any)?.next || null;
    const respUpcoming = (resp as any)?.upcoming || [];

    if (respNext || (respUpcoming && respUpcoming.length > 0)) {
      apiNext = respNext ? { queueNumber: respNext.queueNumber } : null;
      apiUpcoming = (respUpcoming || []).map((p: any) => ({ queueNumber: p.queueNumber }));
    } else {
      // Fallback derive from queue list
      const q = (resp as any)?.queue || [];
      const firstNonServing = q.find((p: any) => p.status !== 'SERVING');
      const rest = q.filter((p: any) => p.status !== 'SERVING' && p.id !== (firstNonServing && firstNonServing.id))
        .map((p: any) => ({ queueNumber: p.queueNumber }));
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
  onQueueItemPress,
  lastUpdate,
  containerStyle
}: Props) => {
  // Try to get cached data immediately (synchronous, no flicker)
  const cachedData = useMemo(() => getCachedData(doctorId), [doctorId]);

  const [loading, setLoading] = useState(false); // Never show explicit loading spinner as per user request
  const [error, setError] = useState<string | null>(externalError);
  const [next, setNext] = useState<{ queueNumber: number | string } | null>(cachedData?.next || null);
  const [upcoming, setUpcoming] = useState<Array<{ queueNumber: number | string }>>(cachedData?.upcoming || []);
  const [containerWidth, setContainerWidth] = useState(0);

  const { socket } = useSocket();
  const { width: screenWidth } = useWindowDimensions();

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

      // Stale-while-revalidate: background update only
      // No longer calls setLoading(true) to avoid UI flicker

      setError(null);
      const resp = await queueService.getDoctorQueueForPatients(currentDoctorId);

      let apiNext: any = null;
      let apiUpcoming: any[] = [];

      const respNext = (resp as any)?.next || null;
      const respUpcoming = (resp as any)?.upcoming || [];

      if (respNext || (respUpcoming && respUpcoming.length > 0)) {
        apiNext = respNext ? { queueNumber: respNext.queueNumber } : null;
        apiUpcoming = (respUpcoming || []).map((p: any) => ({ queueNumber: p.queueNumber }));
      } else {
        // Fallback derive from queue list
        const q = (resp as any)?.queue || [];
        const firstNonServing = q.find((p: any) => p.status !== 'SERVING');
        const rest = q.filter((p: any) => p.status !== 'SERVING' && p.id !== (firstNonServing && firstNonServing.id))
          .map((p: any) => ({ queueNumber: p.queueNumber }));
        apiNext = firstNonServing ? { queueNumber: firstNonServing.queueNumber } : null;
        apiUpcoming = rest;
      }

      // Update cache and state atomically
      setCachedData(currentDoctorId, apiNext, apiUpcoming);
      setNext(apiNext);
      setUpcoming(apiUpcoming);
    } catch (e: any) {
      setError(e?.message || 'Failed to load queue');
      // Don't clear cache on error - keep showing old data
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [doctorId]);

  useEffect(() => {
    // If we have cached data, show it immediately and skip loading
    if (cachedData && !lastUpdate) {
      // Don't reload automatically - keep it stable
      return;
    }

    // Only load if we don't have cached data OR if lastUpdate changed
    load();
  }, [load, cachedData, doctorId]);

  // Handle external updates via lastUpdate prop
  useEffect(() => {
    if (lastUpdate) {
      // Refresh data bypassing local component check (refetch needed)
      load();
    }
  }, [lastUpdate, load]);

  // Real-time socket updates
  useEffect(() => {
    if (!socket || !doctorId) return;

    const handleUpdate = () => {
      console.log(`[NextAndUpcoming] Real-time update for doctor ${doctorId}`);
      load();
    };

    // Listen for events that would change the public queue list
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient:joined', handleUpdate);
    socket.on('queue:patient_left', handleUpdate);
    socket.on('queue:patient:left', handleUpdate);
    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    socket.on('queue:next', handleUpdate);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient:joined', handleUpdate);
      socket.off('queue:patient_left', handleUpdate);
      socket.off('queue:patient:left', handleUpdate);
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('queue:next', handleUpdate);
    };
  }, [socket, doctorId, load]);

  // Memoize computed values to prevent recalculations
  const hasNext = useMemo(() => !!next, [next]);
  // Calculate how many cards can fit in a single row without being cut off
  const maxCards = useMemo(() => {
    const isSmallScreen = screenWidth < 400; // Typical mobile width
    const baseWidth = 62; // 56px card + 6px gap
    
    if (!containerWidth) {
      const estimated = Math.floor((screenWidth - 80) / baseWidth);
      return isSmallScreen ? Math.min(estimated, 5) : Math.min(estimated, 8);
    }
    
    const calculated = Math.floor(containerWidth / baseWidth);
    return isSmallScreen ? Math.min(calculated, 5) : Math.min(calculated, 10);
  }, [containerWidth, screenWidth]);

  const hasUpcoming = useMemo(() => upcoming && upcoming.length > 0, [upcoming]);
  const displayUpcoming = useMemo(() => hasUpcoming ? upcoming.slice(0, maxCards) : [], [hasUpcoming, upcoming, maxCards]);

  return (
    <View
      style={[styles.container, highContrast && { borderColor: themeColors.border, borderWidth: 2 }, containerStyle]}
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

      {error && !hasNext && !hasUpcoming ? (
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
                <Text style={styles.queueNumber}>
                  {String(next?.queueNumber).startsWith('MS-') ? next?.queueNumber : `MS-${next?.queueNumber}`}
                </Text>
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
                <View 
                  style={styles.waitingGrid}
                  onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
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
                      <Text 
                        style={[styles.queueItemNumber, { color: themeColors.primary }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit={true}
                        minimumFontScale={0.8}
                      >
                        {String(item.queueNumber).startsWith('MS-') ? item.queueNumber : `MS-${item.queueNumber}`}
                      </Text>
                      <Text style={[styles.queueItemLabel, { color: themeColors.secondary }]}>
                        #{idx + 2}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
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
  // Check if doctorId changed
  if (prevProps.doctorId !== nextProps.doctorId) return false;

  // Check if lastUpdate changed (crucial for real-time updates)
  if (prevProps.lastUpdate !== nextProps.lastUpdate) return false;

  // Check if loading or error states changed
  if (prevProps.loading !== nextProps.loading) return false;
  if (prevProps.error !== nextProps.error) return false;

  return true;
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
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12, // Reduced from 16
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  gradientOverlay: {
    display: 'none',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10, // Reduced from 12
    position: 'relative',
    zIndex: 1,
  },
  iconContainer: {
    width: 28, // Reduced from 32
    height: 28, // Reduced from 32
    borderRadius: 8, // Reduced from 10
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8, // Reduced from 10
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  titleContainer: {
    flex: 1
  },
  title: {
    fontSize: 14, // Reduced from 16
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 1, // Reduced from 2
    letterSpacing: -0.5,
    lineHeight: 18, // Reduced from 20
  },
  subtitle: {
    fontSize: 11, // Reduced from 12
    color: '#64748B',
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  countBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8, // Reduced from 10
    paddingVertical: 3, // Reduced from 4
    borderRadius: 6, // Reduced from 8
    minWidth: 24, // Reduced from 28
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  countBadgeText: {
    fontSize: 11, // Reduced from 12
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 10, // Reduced from 12
  },
  loadingText: {
    marginTop: 4, // Reduced from 6
    fontSize: 11, // Reduced from 12
    color: GSYPharmaColors.neutral.gray500,
    fontWeight: '500'
  },
  // Error States
  errorOverlay: {
    position: 'absolute',
    top: 6, // Reduced from 8
    right: 6, // Reduced from 8
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    zIndex: 10,
  },
  errorText: {
    fontSize: 9, // Reduced from 10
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
    padding: 12, // Reduced from 16
  },
  errorFallbackTitle: {
    fontSize: 14, // Reduced from 16
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 2, // Reduced from 4
    textAlign: 'center',
  },
  errorFallbackText: {
    fontSize: 11, // Reduced from 12
    color: '#991B1B',
    textAlign: 'center',
    opacity: 0.8,
  },
  content: {
    marginTop: 0, // Reduced from 2
  },
  queueInfo: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10, // Reduced from 12
    position: 'relative',
    zIndex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  nextSection: {
    marginBottom: 8, // Reduced from 12
    paddingBottom: 8, // Reduced from 12
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  upcomingSection: {},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8 // Reduced from 10
  },
  sectionTitle: {
    fontSize: 11, // Reduced from 12
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  nextBadge: {
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 8, // Reduced from 10
    paddingVertical: 3, // Reduced from 4
    borderRadius: 6, // Reduced from 8
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  nextBadgeText: {
    fontSize: 8, // Reduced from 9
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  nextPatientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12, // Reduced from 16
    padding: 12, // Reduced from 16
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 }, // Reduced height
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4 // Reduced from 6
  },
  queueNumberLabel: {
    fontSize: 9, // Reduced from 10
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
  queueNumber: {
    fontSize: 28, // Reduced from 32
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -1,
    lineHeight: 32, // Reduced from 36
    marginVertical: 4, // Reduced from 6
    textAlign: 'center',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4, // Reduced from 6
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8, // Reduced from 10
    paddingVertical: 4, // Reduced from 6
    borderRadius: 100,
  },
  statusText: {
    fontSize: 10, // Reduced from 11
    color: '#0284C7',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  waitingGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    overflow: 'hidden',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    width: '100%',
  },
  queueItem: {
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    width: 56, // Increased from 48 to accommodate 'MS-10' without crowding
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6, // Reduced from 8
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  queueItemNumber: {
    fontSize: 15, // Slightly reduced from 16 to allow more horizontal space
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2, // Reduced from 4
    letterSpacing: -0.5,
  },
  queueItemLabel: {
    fontSize: 8, // Reduced from 9
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  moreItem: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8, // Reduced from 12
    paddingVertical: 8, // Reduced from 10
    borderRadius: 10, // Reduced from 12
    marginRight: 8, // Reduced from 10
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 48, // Reduced from 52
  },
  moreText: {
    fontSize: 12, // Reduced from 13
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.2,
  },
  emptyStateContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12, // Reduced from 16
    position: 'relative',
    zIndex: 1,
    borderWidth: 0,
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 40, // Reduced from 48
    height: 40, // Reduced from 48
    borderRadius: 20, // Reduced from 24
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8, // Reduced from 12
  },
  emptyTitle: {
    fontSize: 14, // Reduced from 16
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4, // Reduced from 6
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 12, // Reduced from 13
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16, // Reduced from 18
    fontWeight: '500',
  },
});


