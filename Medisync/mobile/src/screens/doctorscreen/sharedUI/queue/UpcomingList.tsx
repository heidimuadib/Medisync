import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';

type QueueEntry = {
  id: string;
  queue_type: 'scheduled' | 'walk_in';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  doctor_id: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
};

type Props = {
  items: QueueEntry[];
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function UpcomingList({ items, isMobile, isTablet, isDesktop }: Props) {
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
  const getTitleStyle = () => {
    if (_isMobile) return styles.cardTitle;
    if (_isTablet) return styles.cardTitleTablet;
    if (_isDesktop) return styles.cardTitleDesktop;
    return styles.cardTitle;
  };
  const getRowStyle = () => {
    if (_isMobile) return styles.row;
    if (_isTablet) return styles.rowTablet;
    if (_isDesktop) return styles.rowDesktop;
    return styles.row;
  };
  const getPatientNameStyle = () => {
    if (_isMobile) return styles.patientName;
    if (_isTablet) return styles.patientNameTablet;
    if (_isDesktop) return styles.patientNameDesktop;
    return styles.patientName;
  };

  return (
    <View style={getCardStyle()}>
      <Text style={getTitleStyle()}>Up Next ({items.length})</Text>
      {items.length === 0 ? (
        <Text style={styles.muted}>No patients waiting</Text>
      ) : (
        items.map((item: QueueEntry, index: number) => (
          <View key={item.id} style={[getRowStyle(), index === items.length - 1 && styles.lastRow]}>
            <View style={styles.rowLeft}>
              <View style={styles.queueNumberContainer}>
                <Text style={styles.queueNumber}>#{item.queue_number}</Text>
              </View>
              <View style={[styles.queueTypeBadge, item.queue_type === 'walk_in' ? styles.walkInBadge : styles.scheduledBadge]}>
                <Text style={styles.queueTypeText}>
                  {item.queue_type === 'walk_in' ? 'Walk-in' : 'Scheduled'}
                </Text>
              </View>
            </View>
            <View style={styles.patientInfo}>
              <Text style={getPatientNameStyle()}>{item.patient_name}</Text>
              {item.reason_for_visit && (
                <Text style={styles.reasonText} numberOfLines={2}>
                  {item.reason_for_visit}
                </Text>
              )}
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.checkInTime}>
                {new Date(item.check_in_time).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </Text>
            </View>
          </View>
        ))
      )}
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
    textAlign: 'left',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
    textAlign: 'left',
  },

  // Tablet styles
  cardTitleTablet: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
    textAlign: 'left',
  },
  rowTablet: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  patientNameTablet: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 6,
    textAlign: 'left',
  },

  // Desktop styles
  cardTitleDesktop: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 20,
    textAlign: 'left',
  },
  rowDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  patientNameDesktop: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
    textAlign: 'left',
  },

  // Shared styles
  muted: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    paddingVertical: 20,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  queueNumberContainer: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  queueNumber: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'left',
  },
  queueTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  walkInBadge: {
    backgroundColor: '#fef3c7',
  },
  scheduledBadge: {
    backgroundColor: '#dbeafe',
  },
  queueTypeText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    textAlign: 'left',
  },
  patientInfo: {
    flex: 1,
    marginRight: 12,
  },
  reasonText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    textAlign: 'left',
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  checkInTime: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
    textAlign: 'left',
  },
});
