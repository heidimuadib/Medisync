import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import LinearGradient from '../Gradient';

interface NowServingCardProps {
  nowServing?: number;
  showMockup?: boolean;
  onPress?: () => void;
}

export default function NowServingCard({ nowServing, showMockup = false, onPress }: NowServingCardProps) {
  const mockData = showMockup ? 101 : null;
  const displayData = showMockup ? mockData : nowServing;

  const CardContent = () => (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={['#FFFFFF', '#ECFDF5', '#D1FAE5', '#FFFFFF']}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative Corner */}
      <View style={styles.decorativeCorner} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>💚</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Now Serving</Text>
          <Text style={styles.subtitle}>Patient currently in consultation</Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {displayData ? (
          <View style={styles.servingInfo}>
            <View style={styles.queueNumberContainer}>
              <Text style={styles.queueNumberLabel}>Queue No.</Text>
              <Text style={styles.queueNumber}>{displayData}</Text>
            </View>

            <View style={styles.statusIndicator}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Ongoing Consultation</Text>
            </View>

            <View style={styles.timeInfo}>
              <Text style={styles.timeLabel}>Started</Text>
              <Text style={styles.timeValue}>2 min ago</Text>
            </View>

            {onPress && (
              <View style={styles.actionHint}>
                <Text style={styles.actionHintText}>Tap to mark as completed</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIcon}>🩺</Text>
              </View>
              <Text style={styles.emptyTitle}>No Active Session</Text>
              <Text style={styles.emptyDescription}>
                Waiting for the next patient to begin consultation
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );

  // Make clickable only if there's an active consultation
  if (displayData && onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <CardContent />
      </TouchableOpacity>
    );
  }

  return <CardContent />;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    marginHorizontal: 8,
    marginBottom: 14,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    position: 'relative',
    overflow: 'hidden',
  },

  gradientBackground: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
  },

  decorativeCorner: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 120,
    height: 120,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderBottomLeftRadius: 120,
    transform: [{ rotate: '15deg' }],
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    zIndex: 10,
  },

  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  icon: {
    fontSize: 18,
  },

  titleContainer: {
    flex: 1,
  },

  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#065F46',
    marginBottom: 2,
  },

  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },

  content: {
    marginTop: 4,
  },

  servingInfo: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },

  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },

  queueNumberLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginRight: 4,
  },

  queueNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: -0.8,
  },

  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },

  statusText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },

  timeInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  timeLabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  timeValue: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },

  actionHint: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#D1FAE5',
  },

  actionHintText: {
    fontSize: 11,
    color: '#047857',
    textAlign: 'center',
    fontWeight: '600',
    fontStyle: 'italic',
  },

  emptyStateContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },

  emptyState: {
    alignItems: 'center',
  },

  emptyIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  emptyIcon: {
    fontSize: 20,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 4,
  },

  emptyDescription: {
    fontSize: 12,
    color: '#065F46',
    textAlign: 'center',
    lineHeight: 17,
  },
});

