import React, { useState, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { DateTimePicker } from './DateTimePicker';
import { BaseAppointment, Doctor } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';
import { X } from 'lucide-react-native';

interface RescheduleModalProps {
  visible: boolean;
  onClose: () => void;
  appointment: BaseAppointment | null;
  onReschedule: (newDate: string) => Promise<void>;
  loading?: boolean;
}

const RescheduleModal: React.FC<RescheduleModalProps> = ({
  visible,
  onClose,
  appointment,
  onReschedule,
  loading = false,
}) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const handleReschedule = useCallback(async () => {
    if (selectedDate) {
      await onReschedule(selectedDate);
      onClose();
    }
  }, [selectedDate, onReschedule, onClose]);

  if (!appointment) return null;

  const doctor: Doctor = (appointment as any).doctor;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Reschedule Appointment</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X {...({ size: 24, color: '#64748B' } as any)} />
            </TouchableOpacity>
          </View>

          <View style={styles.infoContainer}>
            <Text style={styles.infoText}>
              Current Date: <Text style={styles.boldText}>{appointment.appointmentDate}</Text>
            </Text>
            <Text style={styles.infoText}>
              Doctor: <Text style={styles.boldText}>Dr. {doctor?.firstName} {doctor?.lastName}</Text>
            </Text>
          </View>

          <View style={styles.pickerContainer}>
            <DateTimePicker
              doctor={doctor}
              date={selectedDate}
              onSelectDate={setSelectedDate}
              canContinue={!!selectedDate}
              onContinue={handleReschedule}
            />
          </View>

          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
  },
  closeButton: {
    padding: 4,
  },
  infoContainer: {
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  infoText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  boldText: {
    fontWeight: '600',
    color: '#1E293B',
  },
  pickerContainer: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});

export default RescheduleModal;
