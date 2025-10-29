import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MediSyncColors } from '../../theme';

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
          <Text style={styles.icon}>🩺</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Now Serving</Text>
          <Text style={styles.subtitle}>Current consultation in progress</Text>
        </View>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>LIVE</Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {displayData ? (
          <View style={styles.servingInfo}>
            <View style={styles.queueNumberSection}>
              <Text style={styles.queueNumberLabel}>Queue Number</Text>
              <View style={styles.queueNumberContainer}>
                <Text style={styles.queueNumber}>{displayData}</Text>
                <View style={styles.queueNumberAccent} />
              </View>
            </View>

            <View style={styles.statusSection}>
              <View style={styles.statusIndicator}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>In Consultation</Text>
              </View>
              <View style={styles.timeInfo}>
                <Text style={styles.timeValue}>Started 2m ago</Text>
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
                <Text style={styles.emptyIcon}>⏸️</Text>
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
    borderColor: MediSyncColors.status.success,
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
    backgroundColor: MediSyncColors.status.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    shadowColor: MediSyncColors.status.success,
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
    flex: 1,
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
    fontWeight: '500',
  },

  statusBadge: {
    backgroundColor: MediSyncColors.status.success,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },

  statusBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: MediSyncColors.neutral.white,
    letterSpacing: 0.3,
  },

  content: {
    marginTop: 2,
  },

  servingInfo: {
    backgroundColor: MediSyncColors.status.success + '08',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: MediSyncColors.status.success + '20',
  },

  queueNumberSection: {
    marginBottom: 10,
  },

  queueNumberLabel: {
    fontSize: 10,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },

  queueNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: MediSyncColors.status.success,
    letterSpacing: -0.5,
  },

  queueNumberAccent: {
    width: 0,
    height: 0,
    marginLeft: 0,
  },

  statusSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: MediSyncColors.status.success,
    marginRight: 8,
  },

  statusText: {
    fontSize: 12,
    color: MediSyncColors.status.success,
    fontWeight: '600',
  },

  timeInfo: {
    alignItems: 'flex-end',
  },

  timeValue: {
    fontSize: 11,
    color: MediSyncColors.neutral.gray700,
    fontWeight: '600',
  },

  actionHint: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: MediSyncColors.status.success + '20',
  },

  actionHintText: {
    fontSize: 12,
    color: MediSyncColors.status.success,
    textAlign: 'center',
    fontWeight: '500',
    fontStyle: 'italic',
  },

  emptyStateContainer: {
    backgroundColor: MediSyncColors.neutral.gray100,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },

  emptyState: {
    alignItems: 'center',
  },

  emptyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: MediSyncColors.neutral.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  emptyIcon: {
    fontSize: 24,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray700,
    marginBottom: 6,
  },

  emptyDescription: {
    fontSize: 13,
    color: MediSyncColors.neutral.gray500,
    textAlign: 'center',
    lineHeight: 18,
  },
});

