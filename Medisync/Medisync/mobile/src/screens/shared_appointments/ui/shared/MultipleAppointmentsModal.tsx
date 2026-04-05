import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Platform, useWindowDimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { DoctorAppointment } from '../../types/appointment.types';
import { AppointmentStatus } from '../../types/appointment.types';

interface MultipleAppointmentsModalProps {
  visible: boolean;
  appointments: DoctorAppointment[] | null;
  date: string | null;
  onClose: () => void;
  onAppointmentPress: (appointment: DoctorAppointment) => void;
  modalHeight?: number;
}

const getStatusColor = (status: AppointmentStatus | string) => {
  switch (status) {
    case AppointmentStatus.APPROVED:
    case AppointmentStatus.SCHEDULED:
    case 'APPROVED':
    case 'SCHEDULED':
      return '#10B981';
    case AppointmentStatus.COMPLETED:
    case 'COMPLETED':
      return '#3B82F6';
    case AppointmentStatus.CANCELLED:
    case 'CANCELLED':
    case AppointmentStatus.REJECTED:
    case 'REJECTED':
      return '#EF4444';
    case AppointmentStatus.PENDING:
    case 'PENDING':
      return '#F59E0B';
    case AppointmentStatus.NO_SHOW:
    case 'NO_SHOW':
      return '#DC2626';
    case AppointmentStatus.RESCHEDULED:
    case 'RESCHEDULED':
      return '#F59E0B';
    default:
      return '#6B7280';
  }
};

export default function MultipleAppointmentsModal({
  visible,
  appointments,
  date,
  onClose,
  onAppointmentPress,
}: MultipleAppointmentsModalProps) {
  const { width } = useWindowDimensions();

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Select Date';
    try {
      const d = new Date(dateString + 'T00:00:00');
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const sortedAppointments = React.useMemo(() => {
    if (!appointments) return [];
    return [...appointments].sort((a, b) => {
      const timeA = (a as any).appointmentTime || '00:00';
      const timeB = (b as any).appointmentTime || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [appointments]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Tap outside to close */}
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

        {/* Bottom sheet panel */}
        <View style={styles.sheet}>
          {/* Drag handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{formatDate(date)}</Text>
              <Text style={styles.subtitle}>{appointments?.length || 0} appointment{(appointments?.length || 0) !== 1 ? 's' : ''}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable list occupies ALL remaining space */}
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
            bounces={true}
          >
            {sortedAppointments.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No appointments found</Text>
              </View>
            ) : (
              sortedAppointments.map((apt: any, index: number) => {
                const patient = apt.patient || {};
                const pFN = patient.firstName || patient.first_name || apt.patientFirstName || apt.patient_first_name || apt.firstName || '';
                const pLN = patient.lastName || patient.last_name || apt.patientLastName || apt.patient_last_name || apt.lastName || '';
                const fullName = `${pFN} ${pLN}`.trim() || 'Unknown Patient';
                const phone = patient.phoneNumber || patient.phone_number || apt.phoneNumber || apt.patientPhone || '';
                const color = getStatusColor(apt.status);

                return (
                  <TouchableOpacity
                    key={apt.id || `apt-${index}`}
                    onPress={() => onAppointmentPress(apt)}
                    activeOpacity={0.75}
                    style={styles.card}
                  >
                    <View style={[styles.cardAccent, { backgroundColor: color }]} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={styles.cardName} numberOfLines={1}>{fullName}</Text>
                        <View style={[styles.badge, { backgroundColor: color + '22', borderColor: color }]}>
                          <Text style={[styles.badgeText, { color }]}>{apt.status}</Text>
                        </View>
                      </View>
                      {apt.appointmentTime ? (
                        <Text style={styles.cardMeta}>🕐 {apt.appointmentTime}</Text>
                      ) : null}
                      {phone ? (
                        <Text style={styles.cardMeta}>📞 {phone}</Text>
                      ) : null}
                      {apt.reasonForVisit ? (
                        <Text style={styles.cardReason} numberOfLines={1}>📋 {apt.reasonForVisit}</Text>
                      ) : null}
                    </View>
                    <MaterialIcons name="chevron-right" size={20} color="#CBD5E1" style={{ marginLeft: 8 }} />
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
    flexDirection: 'column',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 24,
    overflow: 'hidden',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeBtnText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 17,
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 48,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardAccent: {
    width: 4,
    borderRadius: 4,
    alignSelf: 'stretch',
    marginRight: 12,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
  },
  cardReason: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 3,
    fontStyle: 'italic',
  },
  empty: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});
