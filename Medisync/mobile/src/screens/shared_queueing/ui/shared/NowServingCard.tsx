import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface NowServingCardProps {
  nowServing?: number;
  showMockup?: boolean;
  onPress?: () => void;
}

export default function NowServingCard({ nowServing, showMockup = false, onPress }: NowServingCardProps) {
  // Mock data for demonstration
  const mockData = showMockup ? 101 : null;
  const displayData = showMockup ? mockData : nowServing;
  
  const CardContent = () => (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>🟢</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Now Serving</Text>
          <Text style={styles.subtitle}>Currently in consultation</Text>
        </View>
      </View>
      
      <View style={styles.content}>
        {displayData ? (
          <View style={styles.servingInfo}>
            <View style={styles.queueNumberContainer}>
              <Text style={styles.queueNumberLabel}>Queue #</Text>
              <Text style={styles.queueNumber}>{displayData}</Text>
            </View>
            <View style={styles.statusIndicator}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>In Consultation</Text>
            </View>
            <View style={styles.timeInfo}>
              <Text style={styles.timeLabel}>Started</Text>
              <Text style={styles.timeValue}>2 min ago</Text>
            </View>
            {onPress && (
              <View style={styles.actionHint}>
                <Text style={styles.actionHintText}>Tap to mark as finished</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIcon}>👨‍⚕️</Text>
              </View>
              <Text style={styles.emptyTitle}>No Active Consultation</Text>
              <Text style={styles.emptyDescription}>No patient is currently being served</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );

  // If there's a patient being served and onPress is provided, make it clickable
  if (displayData && onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <CardContent />
      </TouchableOpacity>
    );
  }

  // Otherwise, render as non-clickable
  return <CardContent />;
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#dcfce7',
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
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  content: {
    paddingLeft: 0,
  },
  servingInfo: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  queueNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  queueNumberLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginRight: 6,
  },
  queueNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: -1,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '600',
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeValue: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  emptyStateContainer: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  emptyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dcfce7',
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
    letterSpacing: -0.3,
  },
  emptyDescription: {
    fontSize: 12,
    color: '#10b981',
    textAlign: 'center',
    lineHeight: 16,
  },
  actionHint: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#d1fae5',
  },
  actionHintText: {
    fontSize: 11,
    color: '#059669',
    textAlign: 'center',
    fontWeight: '600',
    fontStyle: 'italic',
  },
});