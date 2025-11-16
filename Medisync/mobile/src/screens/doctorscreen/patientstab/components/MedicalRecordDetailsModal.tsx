import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView,
  Dimensions,
  Platform,
  Linking
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { MedicalRecord } from '../types/patient.types';
import { formatDateTime, formatDate } from '../utils/date.utils';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface PatientInfo {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  address?: string;
  age?: number;
}

interface MedicalRecordDetailsModalProps {
  visible: boolean;
  record: MedicalRecord | null;
  patient?: PatientInfo;
  onClose: () => void;
  onDocumentPress?: (documentUrl: string) => void;
}

const IconWrapper: React.FC<{ name: string; size: number; color: string }> = ({ name, size, color }) => {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialIcons name={name as any} size={size} color={color} />
    </View>
  );
};

export default function MedicalRecordDetailsModal({ 
  visible, 
  record, 
  patient, 
  onClose,
  onDocumentPress 
}: MedicalRecordDetailsModalProps) {
  if (!visible || !record) return null;

  const handleDocumentPress = () => {
    if (record.document_url && onDocumentPress) {
      onDocumentPress(record.document_url);
    } else if (record.document_url) {
      Linking.openURL(record.document_url).catch(() => {
        // Handle error silently
      });
    }
  };

  const visitDateLabel = record.visit_date ? formatDate(record.visit_date) : 'Not specified';
  const visitTimeLabel = record.created_at
    ? new Date(record.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null;

  type DetailSection = {
    key: string;
    label: string;
    value: string;
    icon: keyof typeof MaterialIcons.glyphMap;
    iconColor: string;
    iconBg: string;
  };

  const detailSections: DetailSection[] = [
    record.chief_complaint
      ? {
          key: 'chief',
          label: 'Chief Complaint',
          value: record.chief_complaint,
          icon: 'psychology',
          iconColor: '#2563eb',
          iconBg: 'rgba(37, 99, 235, 0.14)',
        }
      : null,
    record.diagnosis
      ? {
          key: 'diagnosis',
          label: 'Diagnosis',
          value: record.diagnosis,
          icon: 'healing',
          iconColor: '#0ea5e9',
          iconBg: 'rgba(14, 165, 233, 0.14)',
        }
      : null,
    record.treatment_prescription
      ? {
          key: 'treatment',
          label: 'Treatment / Prescription',
          value: record.treatment_prescription,
          icon: 'medication',
          iconColor: '#10b981',
          iconBg: 'rgba(16, 185, 129, 0.14)',
        }
      : null,
    record.lab_requests
      ? {
          key: 'labs',
          label: 'Lab Requests',
          value: record.lab_requests,
          icon: 'science',
          iconColor: '#f97316',
          iconBg: 'rgba(249, 115, 22, 0.14)',
        }
      : null,
    record.notes
      ? {
          key: 'notes',
          label: 'Additional Notes',
          value: record.notes,
          icon: 'sticky-note-2',
          iconColor: '#8b5cf6',
          iconBg: 'rgba(139, 92, 246, 0.14)',
        }
      : null,
  ].filter((section): section is DetailSection => Boolean(section));

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View style={[
          styles.modalContent,
          Platform.OS === 'web' && { maxHeight: 700 }
        ]}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <View style={styles.headerContent}>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>Medical Record Details</Text>
                <Text style={styles.headerSubtitle}>Complete record information</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <IconWrapper name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={true}
            scrollEnabled={true}
          >
            {/* Record Header Card */}
            <View style={styles.recordCard}>
              <View style={styles.cardHeader}>
                <View style={styles.recordIconContainer}>
                  <MaterialIcons name="medical-services" size={22} color="#3b82f6" />
                </View>
                <View style={styles.recordTitleContainer}>
                  <Text style={styles.recordTitle}>Encounter Details</Text>
                  <Text style={styles.recordSubtitle}>
                    Visit Date · {visitDateLabel}
                    {visitTimeLabel ? ` • ${visitTimeLabel}` : ''}
                  </Text>
                  {record.appointment_id ? (
                    <View style={styles.recordMetaRow}>
                      <View style={styles.metaItem}>
                        <IconWrapper name="calendar-today" size={16} color="#64748b" />
                        <Text style={styles.metaText}>Appt #{record.appointment_id}</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {detailSections.length > 0 && (
              <View style={styles.detailsCard}>
                {detailSections.map((section, index) => (
                  <View
                    key={section.key}
                    style={[
                      styles.detailBlock,
                      index !== 0 && styles.detailBlockDivider,
                    ]}
                  >
                    <View style={styles.detailHeader}>
                      <View
                        style={[
                          styles.detailIcon,
                          { backgroundColor: section.iconBg },
                        ]}
                      >
                        <MaterialIcons
                          name={section.icon}
                          size={16}
                          color={section.iconColor}
                        />
                      </View>
                      <Text style={styles.detailLabel}>{section.label}</Text>
                    </View>
                    <Text style={styles.detailValue}>{section.value}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Document */}
            {record.document_url && (
              <View style={styles.detailsCard}>
                <View style={styles.detailBlock}>
                  <View style={styles.detailHeader}>
                    <View
                      style={[
                        styles.detailIcon,
                        { backgroundColor: 'rgba(59, 130, 246, 0.14)' },
                      ]}
                    >
                      <MaterialIcons name="attachment" size={16} color="#3b82f6" />
                    </View>
                    <Text style={styles.detailLabel}>Attached Document</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.documentButton}
                    onPress={handleDocumentPress}
                    activeOpacity={0.7}
                  >
                    <MaterialIcons name="description" size={18} color="#3b82f6" />
                    <Text style={styles.documentButtonText}>View Document</Text>
                    <MaterialIcons name="open-in-new" size={14} color="#3b82f6" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Metadata Footer */}
            {record.updated_at && record.updated_at !== record.created_at ? (
              <View style={styles.metadataCard}>
                <View style={styles.metadataRow}>
                  <IconWrapper name="edit" size={14} color="#94a3b8" />
                  <Text style={styles.metadataLabel}>Updated at:</Text>
                  <Text style={styles.metadataValue}>
                    {formatDateTime(record.updated_at)}
                  </Text>
                </View>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? 16 : 12,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: Platform.OS === 'web' ? '82%' : screenWidth - 48,
    maxWidth: 520,
    height: Platform.OS === 'web' ? '78%' : screenHeight * 0.78,
    maxHeight: Platform.OS === 'web' ? 640 : screenHeight * 0.78,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
      },
    }),
  },
  headerSection: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  closeButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 8,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  recordIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  recordTitleContainer: {
    flex: 1,
  },
  recordTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  recordSubtitle: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 6,
  },
  recordMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionContent: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 20,
    fontWeight: '400',
  },
  detailsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  detailBlock: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  detailBlockDivider: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  detailValue: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
    color: '#475569',
    fontWeight: '500',
  },
  documentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  documentButtonText: {
    fontSize: 13,
    color: '#3b82f6',
    fontWeight: '600',
    flex: 1,
  },
  metadataCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 12,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metadataLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    minWidth: 64,
  },
  metadataValue: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
});

