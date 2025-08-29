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

export default function MobileAppointmentCard({ id, timeText, dateText, doctorName, reason, onCancel, showActions }: Props) {
  return (
    <View style={[styles.appointmentCard, styles.appointmentCardMobile]}>
      <View style={[styles.appointmentHeader, styles.appointmentHeaderMobile]}>
        <View style={styles.appointmentTimeContainer}>
          <Text style={[styles.appointmentTime, styles.appointmentTimeMobile]}>{timeText}</Text>
          <Text style={[styles.appointmentDate, styles.appointmentDateMobile]}>{dateText}</Text>
        </View>
        <View style={styles.appointmentStatus}>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>Scheduled</Text>
          </View>
        </View>
      </View>

      <View style={styles.appointmentDetails}>
        <Text style={[styles.doctorName, styles.doctorNameMobile]}>{doctorName || 'Dr. Unknown'}</Text>
        <Text style={[styles.appointmentReason, styles.appointmentReasonMobile]}>{reason || 'General consultation'}</Text>
        <Text style={styles.appointmentLocation}>📍 Clinic Consultation</Text>
      </View>

      {showActions && (
        <View style={[styles.appointmentActions, styles.appointmentActionsMobile]}>
          <TouchableOpacity style={[styles.actionButton, styles.actionButtonMobile]}>
            <Text style={[styles.actionButtonText, styles.actionButtonTextMobile]}>📅 Add to Calendar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.actionButtonMobile]}>
            <Text style={[styles.actionButtonText, styles.actionButtonTextMobile]}>🔄 Reschedule</Text>
          </TouchableOpacity>
          {onCancel ? (
            <TouchableOpacity style={[styles.actionButton, styles.cancelButton, styles.actionButtonMobile]} onPress={() => onCancel(id)}>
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
  appointmentCardMobile: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  appointmentHeaderMobile: {
    marginBottom: 16,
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
  appointmentTimeMobile: {
    fontSize: 20,
  },
  appointmentDate: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  appointmentDateMobile: {
    fontSize: 14,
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
  doctorNameMobile: {
    fontSize: 18,
  },
  appointmentReason: {
    fontSize: 16,
    color: '#34495e',
    marginBottom: 8,
  },
  appointmentReasonMobile: {
    fontSize: 14,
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
  appointmentActionsMobile: {
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  actionButtonMobile: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flex: 1,
    minWidth: '30%',
  },
  actionButtonText: {
    color: '#2c3e50',
    fontSize: 14,
    fontWeight: '500',
  },
  actionButtonTextMobile: {
    fontSize: 12,
  },
  cancelButton: {
    backgroundColor: '#fff5f5',
    borderColor: '#fed7d7',
  },
  cancelButtonText: {
    color: '#e53e3e',
  },
});
