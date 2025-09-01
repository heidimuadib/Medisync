import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';

export type QueueEntry = {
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
  entry?: QueueEntry;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function NowServingCard({ entry, isMobile, isTablet, isDesktop }: Props) {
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
  const getPatientNameStyle = () => {
    if (_isMobile) return styles.nowServing;
    if (_isTablet) return styles.nowServingTablet;
    if (_isDesktop) return styles.nowServingDesktop;
    return styles.nowServing;
  };

  return (
    <View style={getCardStyle()}>
      <Text style={getTitleStyle()}>Now Serving</Text>
      <Text style={getPatientNameStyle()}>{entry ? entry.patient_name : '-'}</Text>
      {entry && (
        <View style={styles.patientDetails}>
          <Text style={styles.queueNumber}>Queue #{entry.queue_number}</Text>
          <Text style={styles.queueType}>
            {entry.queue_type === 'walk_in' ? 'Walk-in Patient' : 'Scheduled Appointment'}
          </Text>
          {entry.reason_for_visit && (
            <Text style={styles.reasonText} numberOfLines={2}>
              {entry.reason_for_visit}
            </Text>
          )}
        </View>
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'left',
  },
  nowServing: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginTop: 4,
    textAlign: 'left',
  },

  // Tablet styles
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
  cardTitleTablet: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
    textAlign: 'left',
  },
  nowServingTablet: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginTop: 8,
    textAlign: 'left',
  },

  // Desktop styles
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
  cardTitleDesktop: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
    textAlign: 'left',
  },
  nowServingDesktop: {
    fontSize: 36,
    fontWeight: '800',
    color: '#111827',
    marginTop: 12,
    textAlign: 'left',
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

  // Shared styles
  patientDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  queueNumber: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'left',
  },
  queueType: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 8,
    textAlign: 'left',
  },
  reasonText: {
    fontSize: 14,
    color: '#374151',
    fontStyle: 'italic',
    textAlign: 'left',
  },
});
