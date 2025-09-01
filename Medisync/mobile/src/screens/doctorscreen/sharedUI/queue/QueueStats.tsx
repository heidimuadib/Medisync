import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';

type Props = {
  waiting: number;
  finished: number;
  inConsultation: number;
  total: number;
  walkInCount: number;
  scheduledCount: number;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function QueueStats({
  waiting,
  finished,
  inConsultation,
  total,
  walkInCount,
  scheduledCount,
  isMobile,
  isTablet,
  isDesktop
}: Props) {
  const { width } = useWindowDimensions();
  // Compute breakpoints if not provided
  const _isMobile = isMobile ?? width < 768;
  const _isTablet = isTablet ?? (width >= 768 && width < 1024);
  const _isDesktop = isDesktop ?? width >= 1024;

  const getCardStyle = () => {
    if (_isMobile) return styles.card;
    if (_isTablet) return styles.cardTablet;
    if (_isDesktop) return styles.cardDesktop;
    return styles.card;
  };
  const getStatsGridStyle = () => {
    if (_isMobile) return styles.statsGrid;
    if (_isTablet) return styles.statsGridTablet;
    if (_isDesktop) return styles.statsGridDesktop;
    return styles.statsGrid;
  };
  const getStatItemStyle = () => {
    if (_isMobile) return styles.statItem;
    if (_isTablet) return styles.statItemTablet;
    if (_isDesktop) return styles.statItemDesktop;
    return styles.statItem;
  };

  return (
    <View style={getCardStyle()}>
      <Text style={styles.cardTitle}>Queue Statistics</Text>
      <View style={getStatsGridStyle()}>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{waiting}</Text>
          <Text style={styles.statLabel}>Waiting</Text>
        </View>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{inConsultation}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{finished}</Text>
          <Text style={styles.statLabel}>Finished</Text>
        </View>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{walkInCount}</Text>
          <Text style={styles.statLabel}>Walk-in</Text>
        </View>
        <View style={getStatItemStyle()}>
          <Text style={styles.statNumber}>{scheduledCount}</Text>
          <Text style={styles.statLabel}>Scheduled</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  card: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    alignSelf: 'stretch',
    minWidth: 200,
    width: '100%',
  },
  cardTablet: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 2,
    alignSelf: 'stretch',
    minWidth: 200,
    width: '100%',
  },
  cardDesktop: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 2,
    alignSelf: 'stretch',
    minWidth: 200,
    width: '100%',
  },
  cardMobile: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    alignSelf: 'stretch',
    minWidth: 200,
    width: '100%',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statItem: {
    flex: 1,
    minWidth: 80,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
    margin: 4,
  },

  // Tablet styles
  statsGridTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statItemTablet: {
    flex: 1,
    minWidth: 100,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 10,
    margin: 6,
  },

  // Desktop styles
  statsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  statItemDesktop: {
    flex: 1,
    minWidth: 120,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 12,
    margin: 8,
  },

  // Shared styles
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
    textAlign: 'left',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3b82f6',
    marginBottom: 4,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    textAlign: 'center',
  },
});
