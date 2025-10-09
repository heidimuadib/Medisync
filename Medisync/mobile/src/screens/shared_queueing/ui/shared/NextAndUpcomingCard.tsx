import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

interface NextAndUpcomingCardProps {
  nextPatient?: {
    queueNumber: number;
    isYou?: boolean;
  };
  upcoming?: Array<{
    queueNumber: number;
  }>;
  showMockup?: boolean;
}

export default function NextAndUpcomingCard({ nextPatient, upcoming, showMockup = false }: NextAndUpcomingCardProps) {
  // Mock data for demonstration - show user as next in line
  const mockNextPatient = showMockup ? { queueNumber: 102, isYou: true } : null;
  const mockUpcoming = showMockup ? [
    { queueNumber: 103 },
    { queueNumber: 104 },
    { queueNumber: 105 }
  ] : [];
  
  const displayNextPatient = showMockup ? mockNextPatient : nextPatient;
  const displayUpcoming = showMockup ? mockUpcoming : (upcoming || []);
  
  const hasNext = !!displayNextPatient;
  const hasUpcoming = displayUpcoming && displayUpcoming.length > 0;
  const displayUpcomingList = hasUpcoming ? displayUpcoming.slice(0, 4) : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⏭️</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Next & Upcoming</Text>
          <Text style={styles.subtitle}>Queue progression</Text>
        </View>
      </View>
      
      <View style={styles.content}>
        {(hasNext || hasUpcoming) ? (
          <View style={styles.queueInfo}>
            {/* Next Patient Section */}
            {hasNext && (
              <View style={styles.nextSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Next Patient</Text>
                  {displayNextPatient.isYou && (
                    <View style={styles.youBadge}>
                      <Text style={styles.youText}>You</Text>
                    </View>
                  )}
                </View>
                <View style={styles.nextPatientInfo}>
                  <Text style={styles.queueNumberLabel}>Queue #</Text>
                  <Text style={styles.queueNumber}>{displayNextPatient.queueNumber}</Text>
                  {displayNextPatient.isYou && (
                    <Text style={styles.youNextText}>You're next!</Text>
                  )}
                </View>
                {!displayNextPatient.isYou && (
                  <View style={styles.statusIndicator}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>Waiting in line</Text>
                  </View>
                )}
              </View>
            )}

            {/* Upcoming Patients Section */}
            {hasUpcoming && (
              <View style={styles.upcomingSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Upcoming ({displayUpcoming.length})</Text>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.scrollContent}
                >
                  {displayUpcomingList.map((item, index) => (
                    <View key={index} style={styles.queueItem}>
                      <Text style={styles.queueNumberLabel}>Q-</Text>
                      <Text style={styles.queueNumber}>{item.queueNumber}</Text>
                    </View>
                  ))}
                  {displayUpcoming.length > 4 && (
                    <View style={styles.moreItem}>
                      <Text style={styles.moreText}>+{displayUpcoming.length - 4}</Text>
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
                <Text style={styles.emptyIcon}>📋</Text>
              </View>
              <Text style={styles.emptyTitle}>No Queue Activity</Text>
              <Text style={styles.emptyDescription}>No patients are waiting in queue</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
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
    backgroundColor: '#f3e8ff',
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
  queueInfo: {
    backgroundColor: '#faf5ff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  nextSection: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9d5ff',
  },
  upcomingSection: {
    // No margin bottom for last section
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  youBadge: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  youText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400e',
  },
  nextPatientInfo: {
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
    fontSize: 20,
    fontWeight: '800',
    color: '#8b5cf6',
    letterSpacing: -1,
  },
  youNextText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fbbf24',
    marginLeft: 12,
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8b5cf6',
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#8b5cf6',
    fontWeight: '600',
  },
  scrollContent: {
    paddingRight: 16,
  },
  queueItem: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreItem: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  emptyStateContainer: {
    backgroundColor: '#faf5ff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  emptyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3e8ff',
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
    color: '#8b5cf6',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  emptyDescription: {
    fontSize: 12,
    color: '#a78bfa',
    textAlign: 'center',
    lineHeight: 16,
  },
});
