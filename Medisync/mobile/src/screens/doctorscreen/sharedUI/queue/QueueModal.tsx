import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  useWindowDimensions,
  TouchableWithoutFeedback
} from 'react-native';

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
  visible: boolean;
  onClose: () => void;
  queueData: {
    waiting: QueueEntry[];
    inConsultation: QueueEntry[];
    finished: QueueEntry[];
  };
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function QueueModal({ 
  visible, 
  onClose, 
  queueData, 
  isMobile, 
  isTablet, 
  isDesktop 
}: Props) {
  const { width, height } = useWindowDimensions();
  
  // Enhanced responsive breakpoints
  const isExtraSmall = width < 480;
  const isSmall = width >= 480 && width < 640;
  const isMedium = width >= 640 && width < 768;
  const isLarge = width >= 768 && width < 1024;
  const isExtraLarge = width >= 1024 && width < 1280;
  const is2XL = width >= 1280 && width < 1536;
  const is3XL = width >= 1536;

  // Compute breakpoints if not provided
  const _isMobile = isMobile ?? width < 768;
  const _isTablet = isTablet ?? (width >= 768 && width < 1024);
  const _isDesktop = isDesktop ?? width >= 1024;

  // Responsive configuration
  const modalConfig = {
    modal: {
      paddingHorizontal: isExtraSmall ? 16 : isSmall ? 20 : isMedium ? 24 : isLarge ? 32 : isExtraLarge ? 40 : is2XL ? 48 : 56,
      paddingVertical: isExtraSmall ? 20 : isSmall ? 24 : isMedium ? 28 : isLarge ? 32 : isExtraLarge ? 36 : is2XL ? 40 : 44,
    },
    title: {
      fontSize: isExtraSmall ? 18 : isSmall ? 20 : isMedium ? 22 : isLarge ? 24 : isExtraLarge ? 26 : is2XL ? 28 : 30,
      marginBottom: isExtraSmall ? 16 : isSmall ? 18 : isMedium ? 20 : isLarge ? 22 : isExtraLarge ? 24 : is2XL ? 26 : 28,
    },
    sectionTitle: {
      fontSize: isExtraSmall ? 16 : isSmall ? 17 : isMedium ? 18 : isLarge ? 19 : isExtraLarge ? 20 : is2XL ? 21 : 22,
      marginBottom: isExtraSmall ? 12 : isSmall ? 14 : isMedium ? 16 : isLarge ? 18 : isExtraLarge ? 20 : is2XL ? 22 : 24,
    },
    patientRow: {
      paddingVertical: isExtraSmall ? 12 : isSmall ? 14 : isMedium ? 16 : isLarge ? 18 : isExtraLarge ? 20 : is2XL ? 22 : 24,
    },
    patientName: {
      fontSize: isExtraSmall ? 14 : isSmall ? 15 : isMedium ? 16 : isLarge ? 17 : isExtraLarge ? 18 : is2XL ? 19 : 20,
    },
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING':
        return '#f59e0b';
      case 'IN_CONSULTATION':
        return '#10b981';
      case 'FINISHED':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'WAITING':
        return 'Waiting';
      case 'IN_CONSULTATION':
        return 'In Consultation';
      case 'FINISHED':
        return 'Finished';
      default:
        return status;
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderPatientRow = (patient: QueueEntry, index: number) => (
    <View key={patient.id} style={[styles.patientRow, modalConfig.patientRow, index === 0 && styles.firstRow]}>
      <View style={styles.patientRowLeft}>
        <View style={styles.queueNumberContainer}>
          <Text style={styles.queueNumber}>#{patient.queue_number}</Text>
        </View>
        <View style={[styles.queueTypeBadge, patient.queue_type === 'walk_in' ? styles.walkInBadge : styles.scheduledBadge]}>
          <Text style={styles.queueTypeText}>
            {patient.queue_type === 'walk_in' ? 'Walk-in' : 'Scheduled'}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(patient.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(patient.status) }]}>
            {getStatusText(patient.status)}
          </Text>
        </View>
      </View>
      <View style={styles.patientInfo}>
        <Text style={[styles.patientName, modalConfig.patientName]}>{patient.patient_name}</Text>
        {patient.reason_for_visit && (
          <Text style={styles.reasonText} numberOfLines={2}>
            {patient.reason_for_visit}
          </Text>
        )}
      </View>
      <View style={styles.patientRowRight}>
        <Text style={styles.checkInTime}>
          {formatTime(patient.check_in_time)}
        </Text>
        {patient.consultation_start_time && (
          <Text style={styles.consultationTime}>
            Started: {formatTime(patient.consultation_start_time)}
          </Text>
        )}
      </View>
    </View>
  );

  const renderSection = (title: string, patients: QueueEntry[], count: number) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, modalConfig.sectionTitle]}>
        {title} ({count})
      </Text>
      {patients.length === 0 ? (
        <Text style={styles.emptyText}>No patients in this status</Text>
      ) : (
        <View style={styles.patientList}>
          {patients.map((patient, index) => renderPatientRow(patient, index))}
        </View>
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={[styles.modal, modalConfig.modal, { maxHeight: height * 0.8, width: Math.min(800, width * 0.9) }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, modalConfig.title]}>All Queue Patients</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
              
              <ScrollView 
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
              >
                {renderSection('In Consultation', queueData.inConsultation, queueData.inConsultation.length)}
                {renderSection('Waiting', queueData.waiting, queueData.waiting.length)}
                {renderSection('Finished', queueData.finished, queueData.finished.length)}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    maxWidth: 800,
    // maxHeight is provided dynamically
    // width is provided dynamically
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 16,
  },
  modalTitle: {
    fontWeight: '800',
    color: '#0f172a',
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  patientList: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    overflow: 'hidden',
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  firstRow: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  patientRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    flexWrap: 'wrap',
  },
  queueNumberContainer: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  queueNumber: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  queueTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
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
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  patientInfo: {
    flex: 1,
    marginRight: 12,
  },
  patientName: {
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  patientRowRight: {
    alignItems: 'flex-end',
  },
  checkInTime: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
    marginBottom: 2,
  },
  consultationTime: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '400',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
});
