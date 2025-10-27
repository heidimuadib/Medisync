import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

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
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  icon: {
    fontSize: 18,
  },

  titleContainer: {
    flex: 1,
  },

  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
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
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },

  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },

  queueNumberLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginRight: 4,
  },

  queueNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#059669',
    letterSpacing: -0.5,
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
    fontWeight: '500',
  },

  timeInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  timeLabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  timeValue: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },

  actionHint: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#D1FAE5',
  },

  actionHintText: {
    fontSize: 11,
    color: '#059669',
    textAlign: 'center',
    fontWeight: '500',
    fontStyle: 'italic',
  },

  emptyStateContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },

  emptyState: {
    alignItems: 'center',
  },

  emptyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    fontWeight: '600',
    color: '#059669',
    marginBottom: 4,
  },

  emptyDescription: {
    fontSize: 12,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 17,
  },
});

