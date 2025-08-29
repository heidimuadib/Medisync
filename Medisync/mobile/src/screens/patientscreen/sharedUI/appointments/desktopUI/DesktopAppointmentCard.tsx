import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

type Props = {
  id: string;
  timeText: string;
  dateText: string;
  doctorName?: string;
  reason?: string;
  onCancel?: (id: string) => void;
  showActions?: boolean;
};

export default function DesktopAppointmentCard({ id, timeText, dateText, doctorName, reason, onCancel, showActions }: Props) {
  return (
    <View style={styles.appointmentCard}>
      <View style={styles.appointmentHeader}>
        <View style={styles.appointmentTimeContainer}>
          <Text style={styles.appointmentTime}>{timeText}</Text>
          <Text style={styles.appointmentDate}>{dateText}</Text>
        </View>
        <View style={styles.appointmentStatus}>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Scheduled</Text>
          </View>
        </View>
      </View>

      <View style={styles.appointmentDetails}>
        <Text style={styles.doctorName}>{doctorName || 'Dr. Unknown'}</Text>
        <Text style={styles.appointmentReason}>{reason || 'General consultation'}</Text>
        <Text style={styles.appointmentLocation}>📍 Clinic Consultation</Text>
      </View>

      {showActions && (
        <View style={styles.appointmentActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionButtonText}>📅 Add to Calendar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionButtonText}>🔄 Reschedule</Text>
          </TouchableOpacity>
          {onCancel ? (
            <TouchableOpacity style={[styles.actionButton, styles.cancelButton]} onPress={() => onCancel(id)}>
              <Text style={styles.cancelButtonText}>❌ Cancel</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  appointmentCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  appointmentTimeContainer: {
    flex: 1,
  },
  appointmentTime: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  appointmentStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  appointmentDetails: {
    marginBottom: 24,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  appointmentReason: {
    fontSize: 16,
    color: '#34495e',
    marginBottom: 8,
  },
  appointmentLocation: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  appointmentActions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  actionButtonText: {
    color: '#2c3e50',
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    backgroundColor: '#fff5f5',
    borderColor: '#fed7d7',
  },
  cancelButtonText: {
    color: '#e53e3e',
  },
});
