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
                <Text style={styles.queueNumber}>#{displayData}</Text>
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
      backgroundColor: 'rgba(255, 255, 255, 0.85)',
      borderRadius: 20,
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 12,
      shadowColor: '#3B82F6',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      elevation: 8,
      overflow: 'hidden',
      position: 'relative',
      ...Platform.select({
        web: {
          background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 50%, #DBEAFE 100%)',
          backdropFilter: 'blur(30px) saturate(180%)',
          WebkitBackdropFilter: 'blur(30px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.4)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 8px 32px rgba(59, 130, 246, 0.15), 0 2px 16px rgba(147, 197, 253, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
          ':hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 12px 48px rgba(59, 130, 246, 0.2), 0 4px 24px rgba(147, 197, 253, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
            background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 45%, #DBEAFE 95%)',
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
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '100%',
      backgroundColor: 'transparent',
      ...Platform.select({
        web: {
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(96, 165, 250, 0.08) 25%, rgba(147, 197, 253, 0.05) 50%, transparent 100%)',
        },
      }),
    },

  header: {
    marginBottom: 12,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 50%, #2563EB 100%)',
        boxShadow: '0 6px 20px rgba(59, 130, 246, 0.4), 0 0 0 3px rgba(59, 130, 246, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
        animation: 'pulse-glow 2s ease-in-out infinite',
      },
    }),
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.5,
    lineHeight: 24,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 246, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 50%, #BFDBFE 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 3px 10px rgba(59, 130, 246, 0.2), 0 0 0 2px rgba(59, 130, 246, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
      },
    }),
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 3,
    ...Platform.select({
      web: {
        boxShadow: '0 0 12px rgba(59, 130, 246, 0.8), 0 0 0 2px rgba(59, 130, 246, 0.2)',
        animation: 'pulse-dot 1.5s ease-in-out infinite',
      },
    }),
  },

  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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
    gap: 12,
  },

  queueNumberSection: {
    alignItems: 'center',
    backgroundColor: 'rgba(239, 246, 255, 0.6)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 4px 20px rgba(59, 130, 246, 0.12), 0 0 0 3px rgba(59, 130, 246, 0.05), inset 0 2px 0 rgba(255, 255, 255, 0.8)',
      },
    }),
  },

  queueNumberLabel: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    opacity: 0.8,
  },

  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  queueNumber: {
    fontSize: 56,
    fontWeight: '900',
    color: '#3B82F6',
    letterSpacing: -2,
    lineHeight: 60,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    textAlign: 'center',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #93C5FD 0%, #60A5FA 25%, #3B82F6 50%, #2563EB 75%, #1E40AF 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        textShadow: '0 4px 16px rgba(59, 130, 246, 0.3)',
        filter: 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.4))',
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
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(239, 246, 255, 0.8) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 3px 12px rgba(59, 130, 246, 0.12), 0 0 0 2px rgba(59, 130, 246, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
      },
    }),
  },

  statusText: {
    fontSize: 13,
    color: '#1E40AF',
    fontWeight: '700',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },

  timeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.8) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 3px 12px rgba(100, 116, 139, 0.1), 0 0 0 2px rgba(148, 163, 184, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
      },
    }),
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
    backgroundColor: '#FEFEFE',
    borderRadius: 20,
    padding: 32,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #FAFAFA 100%)',
        boxShadow: '0 2px 12px rgba(5, 150, 105, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
      },
    }),
  },

  emptyState: {
    alignItems: 'center',
  },

  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)',
        boxShadow: '0 4px 16px rgba(100, 116, 139, 0.1)',
      },
    }),
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 12,
    letterSpacing: -0.3,
    lineHeight: 26,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    textAlign: 'center',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #334155 0%, #475569 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },

  emptyDescription: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    opacity: 0.8,
    maxWidth: 280,
  },
});

