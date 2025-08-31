import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  joined: boolean;
  doctorName?: string;
  department?: string;
  queueNumber?: string;
  etaMinutes?: number;
  peopleAhead?: number;
  queueType?: 'scheduled' | 'walk_in';
  reasonForVisit?: string;
  onLeave: () => void;
};

export default function YourQueueCard({ 
  joined, 
  doctorName, 
  department, 
  queueNumber, 
  etaMinutes, 
  peopleAhead,
  queueType,
  reasonForVisit,
  onLeave 
}: Props) {
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  
  return (
    <View style={cardStyle}>
      <View style={styles.header}>
        <Text style={styles.cardTitle}>Your Queue Status</Text>
        {queueType && (
          <View style={[styles.queueTypeBadge, queueType === 'walk_in' ? styles.walkInBadge : styles.scheduledBadge]}>
            <Text style={styles.queueTypeText}>
              {queueType === 'walk_in' ? 'Walk-in' : 'Scheduled'}
            </Text>
          </View>
        )}
      </View>
      
      {joined ? (
        <View>
          {/* Doctor Info */}
          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>Doctor</Text>
            <Text style={styles.doctorName}>{doctorName || 'Unknown'}</Text>
            {department && <Text style={styles.department}>{department}</Text>}
          </View>

          {/* Queue Position */}
          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>Your Position</Text>
            <View style={styles.positionRow}>
              <Text style={styles.queueNumber}>#{queueNumber}</Text>
              {peopleAhead !== undefined && (
                <Text style={styles.peopleAhead}>
                  {peopleAhead === 0 ? 'You are next!' : `${peopleAhead} ${peopleAhead === 1 ? 'person' : 'people'} ahead`}
                </Text>
              )}
            </View>
          </View>

          {/* Wait Time */}
          {etaMinutes !== undefined && (
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Estimated Wait</Text>
              <Text style={styles.etaText}>{etaMinutes} minutes</Text>
            </View>
          )}

          {/* Reason for Visit (Walk-in only) */}
          {queueType === 'walk_in' && reasonForVisit && (
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Reason for Visit</Text>
              <Text style={styles.reasonText}>{reasonForVisit}</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.button, styles.leaveButton]} onPress={onLeave}>
            <Text style={styles.leaveButtonText}>Leave Queue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.muted}>You have not joined any queue yet.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  card: { 
    backgroundColor: '#ffffff', 
    marginHorizontal: 16, 
    marginTop: 12, 
    borderRadius: 12, 
    padding: 16, 
    shadowColor: '#000', 
    shadowOpacity: 0.06, 
    shadowRadius: 8, 
    elevation: 2 
  },
  
  // Web styles
  cardWeb: { 
    backgroundColor: '#ffffff',
    marginLeft: 'auto',
    marginRight: 'auto',
    marginTop: 12, 
    borderRadius: 12, 
    padding: 20, 
    shadowColor: '#000', 
    shadowOpacity: 0.1, 
    shadowRadius: 12, 
    elevation: 2,
    maxWidth: 600,
  },
  
  // Shared styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#0f172a'
  },
  queueTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  walkInBadge: {
    backgroundColor: '#fef3c7',
  },
  scheduledBadge: {
    backgroundColor: '#dbeafe',
  },
  queueTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  infoSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  department: {
    fontSize: 14,
    color: '#64748b',
  },
  positionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  queueNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#3b82f6',
  },
  peopleAhead: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  etaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  reasonText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  muted: { 
    fontSize: 14, 
    color: '#64748b' 
  },
  button: { 
    marginTop: 16, 
    paddingVertical: 12, 
    borderRadius: 10, 
    alignItems: 'center' 
  },
  leaveButton: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  leaveButtonText: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#dc2626' 
  },
});


