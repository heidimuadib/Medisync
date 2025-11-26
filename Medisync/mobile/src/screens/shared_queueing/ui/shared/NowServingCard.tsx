import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, AccessibilityInfo, findNodeHandle } from 'react-native';
import { Stethoscope, Bell, Pause, Clock } from 'lucide-react-native';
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
*/

interface NowServingCardProps {
  nowServing?: number;
  showMockup?: boolean;
  onPress?: () => void;
  loading?: boolean;
  error?: string | null;
  retryCount?: number;
  highContrast?: boolean;
  consultationStartTime?: Date | number | string;
}

// Error Boundary Component
class NowServingCardErrorBoundary extends React.Component<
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
    console.error('NowServingCard Error:', error, errorInfo);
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
        Unable to display consultation status
      </Text>
    </View>
  </View>
);

const NowServingCardComponent = React.memo(function NowServingCard({
  nowServing,
  showMockup = false,
  onPress,
  loading = false,
  error = null,
  retryCount = 0,
  highContrast = false,
  consultationStartTime
}: NowServingCardProps) {
  const mockData = showMockup ? 101 : null;
  const displayData = showMockup ? mockData : nowServing;

  // Memoized computed values for performance
  const cardState = useMemo(() => {
    if (loading) return 'loading';
    if (error) return 'error';
    if (displayData) return 'active';
    return 'empty';
  }, [loading, error, displayData]);

  // State for real-time time updates
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update time more frequently for accurate real-time display
  useEffect(() => {
    if (consultationStartTime && cardState === 'active') {
      // Update immediately on mount/change
      setCurrentTime(Date.now());
      
      const interval = setInterval(() => {
        setCurrentTime(Date.now());
      }, 10000); // Update every 10 seconds for more accurate display

      return () => clearInterval(interval);
    }
  }, [consultationStartTime, cardState]);

  // Format time elapsed with more precise calculations and timezone handling
  const formatTimeElapsed = useCallback((startTime: Date | number | string): string => {
    try {
      let start: number;

      // Handle different input formats and timezone issues
      if (typeof startTime === 'string') {
        // Handle PostgreSQL timestamp with timezone (e.g., "2025-11-18 12:07:17.730724+08")
        if (startTime.match(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}[\.\d]*[+-]\d{2}/)) {
          // PostgreSQL format: "2025-11-18 12:07:17.730724+08"
          // Extract components: year, month, day, hour, minute, second, timezone
          const match = startTime.match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?[+-](\d{2})/);
          if (match) {
            const [, year, month, day, hour, minute, second, ms, tzOffset] = match;
            // Create ISO string with proper timezone: "2025-11-18T12:07:17+08:00"
            const isoString = `${year}-${month}-${day}T${hour}:${minute}:${second}${ms ? '.' + ms : ''}+${tzOffset}:00`;
            start = new Date(isoString).getTime();
          } else {
            // Fallback parsing
            start = new Date(startTime).getTime();
          }
        } else if (startTime.includes('+') || startTime.includes('-')) {
          // Other timezone formats
          start = new Date(startTime).getTime();
        } else {
          // Regular ISO string or date string
          start = new Date(startTime).getTime();
        }
      } else if (startTime instanceof Date) {
        start = startTime.getTime();
      } else {
        start = startTime;
      }

      const now = currentTime;
      const diffMs = Math.max(0, now - start);

      // For very recent consultations (less than 30 seconds)
      if (diffMs < 30000) {
        return 'Just started';
      }

      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        return `Started ${diffDays}d ago`;
      } else if (diffHours > 0) {
        return `Started ${diffHours}h ago`;
      } else if (diffMins < 1) {
        return 'Just started';
      } else if (diffMins === 1) {
        return 'Started 1m ago';
      } else {
        return `Started ${diffMins}m ago`;
      }
    } catch (error) {
      console.warn('Error formatting time elapsed:', error);
      return 'Started recently';
    }
  }, [currentTime]);

  // Get the consultation time text - dynamically updates based on consultation_start_time from DB
  const consultationTimeText = useMemo(() => {
    if (consultationStartTime) {
      return formatTimeElapsed(consultationStartTime);
    }
    return 'Starting...';
  }, [consultationStartTime, formatTimeElapsed, currentTime]);

  const accessibilityLabel = useMemo(() => {
    switch (cardState) {
      case 'loading':
        return 'Loading current consultation status';
      case 'error':
        return `Error loading consultation status: ${error}`;
      case 'active':
        return `Now serving patient number ${displayData}. In consultation. ${consultationTimeText}.`;
      case 'empty':
        return 'No active consultation. Doctor is available for next patient.';
      default:
        return 'Consultation status card';
    }
  }, [cardState, displayData, error, consultationTimeText]);

  // High contrast mode adjustments
  const themeColors = useMemo(() => {
    if (highContrast) {
      return {
        primary: '#FFFFFF',
        secondary: '#000000',
        accent: '#FFFF00',
        background: '#000000',
        text: '#FFFFFF',
      };
    }
    return {
      primary: '#3B82F6',
      secondary: '#64748B',
      accent: '#3B82F6',
      background: '#FFFFFF',
      text: '#0F172A',
    };
  }, [highContrast]);

  // Accessibility announcements for state changes
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(accessibilityLabel);
    }
  }, [accessibilityLabel]);

  const CardContent = useCallback(() => (
    <View
      style={[styles.container, highContrast && { borderColor: themeColors.accent, borderWidth: 2 }]}
      accessible={true}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={displayData && onPress ? 'button' : 'text'}
      accessibilityState={{
        busy: loading,
        disabled: !!error,
        selected: cardState === 'active',
      }}
      accessibilityHint={displayData && onPress ? 'Double tap to complete consultation' : undefined}
    >
      {/* Gradient Overlay */}
      <View style={styles.gradientOverlay} />

      {/* Loading State */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingSpinner} />
          <Text style={[styles.loadingText, { color: themeColors.text }]}>
            Updating status...
          </Text>
        </View>
      )}

      {/* Error State */}
      {error && (
        <View style={styles.errorOverlay}>
          <Text style={[styles.errorText, { color: themeColors.text }]}>
            Connection issue • Retrying ({retryCount}/3)
          </Text>
        </View>
      )}

      {/* Header - Compact & Modern */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.titleWithIcon}>
            <View style={[styles.iconContainer, {
              backgroundColor: themeColors.primary,
              shadowColor: themeColors.primary
            }]}>
              <Stethoscope size={16} {...({ color: '#FFFFFF' } as any)} />
            </View>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Now Serving
            </Text>
          </View>
          {cardState === 'active' && (
            <View style={[styles.statusBadge, {
              borderColor: themeColors.primary,
              shadowColor: themeColors.primary
            }]}>
              <View style={[styles.liveDot, { backgroundColor: themeColors.primary }]} />
              <Text style={[styles.statusBadgeText, { color: themeColors.primary }]}>
                LIVE
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {cardState === 'active' && displayData ? (
          <View style={styles.servingInfo}>
            <View style={styles.queueNumberSection}>
              <Text style={styles.queueNumberLabel}>Queue Number</Text>
              <View style={styles.queueNumberContainer}>
                <Text style={styles.queueNumber}>MS-{displayData}</Text>
              </View>
            </View>

            <View style={styles.statusSection}>
              <View style={styles.statusIndicator}>
                <Bell size={14} {...({ color: '#3B82F6' } as any)} style={{ marginRight: 6 }} />
                <Text style={styles.statusText}>In Consultation</Text>
              </View>
              <View style={styles.timeInfo}>
                <Clock size={12} {...({ color: '#64748B' } as any)} style={{ marginRight: 4 }} />
                <Text style={styles.timeValue}>{consultationTimeText}</Text>
              </View>
            </View>

            {onPress && (
              <View style={styles.actionHint}>
                <Text style={styles.actionHintText}>Tap to complete consultation</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Pause size={20} {...({ color: '#64748B' } as any)} />
              </View>
              <Text style={styles.emptyTitle}>No Active Session</Text>
              <Text style={styles.emptyDescription}>
                Doctor is available for the next patient
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  ), [themeColors, accessibilityLabel, displayData, onPress, loading, error, cardState, consultationTimeText]);

  // Enhanced keyboard navigation and accessibility
  const handleKeyPress = useCallback((event: any) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (displayData && onPress && !loading) {
        onPress();
      }
    }
  }, [displayData, onPress, loading]);

  // Make clickable only if there's an active consultation
  if (displayData && onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={styles.touchableContainer}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`Complete consultation for patient ${displayData}`}
        accessibilityHint="Double tap or press Enter to complete the current consultation"
        disabled={loading || !!error}
        {...Platform.select({
          web: {
            tabIndex: 0,
            onFocus: (e: any) => e.currentTarget.style.outline = `2px solid ${themeColors.accent}`,
            onBlur: (e: any) => e.currentTarget.style.outline = 'none',
            onKeyDown: handleKeyPress,
          },
        })}
      >
        <CardContent />
      </TouchableOpacity>
    );
  }

  return <CardContent />;
});

// Main export with error boundary
function NowServingCardWithBoundary(props: NowServingCardProps) {
  return (
    <NowServingCardErrorBoundary>
      <NowServingCardComponent {...props} />
    </NowServingCardErrorBoundary>
  );
}

NowServingCardWithBoundary.displayName = 'NowServingCard';

export default NowServingCardWithBoundary;

const styles = StyleSheet.create({
    container: {
      backgroundColor: '#ffffff',
      borderRadius: 10,
      padding: 12,
      marginHorizontal: 0,
      marginBottom: 10,
      shadowColor: '#0f172a',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 4,
      overflow: 'hidden',
      position: 'relative',
      borderWidth: 1,
      borderColor: '#e2e8f0',
      ...Platform.select({
        web: {
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          border: '1px solid #e2e8f0',
          ':hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 30px rgba(15, 23, 42, 0.12)',
            borderColor: '#cbd5e1',
          },
        },
      }),
  },
  touchableContainer: {
    borderRadius: 24,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        transition: 'all 0.2s ease',
        ':active': {
          transform: 'scale(0.98)',
        },
      },
    }),
  },
  gradientOverlay: {
      display: 'none',
    },

  header: {
    marginBottom: 10,
    position: 'relative',
    zIndex: 1,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
        boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)',
      },
    }),
  },

  title: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(22, 163, 74, 0.15)',
      },
    }),
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#16a34a',
    ...Platform.select({
      web: {
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        boxShadow: '0 0 0 2px rgba(22, 163, 74, 0.2)',
      },
    }),
  },

  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
    letterSpacing: 0.3,
  },

  // Loading and Error States
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    borderRadius: 14,
  },
  loadingSpinner: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#059669',
    borderTopColor: 'transparent',
    borderRadius: 12,
    marginBottom: 8,
    ...Platform.select({
      web: {
        animation: 'spin 1s linear infinite',
      },
    }),
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
  },
  errorOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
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
    marginTop: 4,
    position: 'relative',
    zIndex: 1,
  },

  servingInfo: {
    gap: 10,
  },

  queueNumberSection: {
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 0,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
        boxShadow: 'inset 0 2px 4px rgba(15, 23, 42, 0.06)',
      },
    }),
  },

  queueNumberLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  queueNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -1,
    lineHeight: 38,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #1e293b 0%, #475569 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },

  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  statusIndicator: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },

  statusText: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '700',
  },

  timeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fde68a',
  },

  timeValue: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },

  actionHint: {
    marginTop: 12,
    alignItems: 'center',
  },

  actionHintText: {
    fontSize: 11,
    color: '#3B82F6',
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.3,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    opacity: 0.7,
  },

  emptyStateContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 20,
    borderWidth: 0,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      },
    }),
  },

  emptyState: {
    alignItems: 'center',
  },

  emptyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
      },
    }),
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },
});

