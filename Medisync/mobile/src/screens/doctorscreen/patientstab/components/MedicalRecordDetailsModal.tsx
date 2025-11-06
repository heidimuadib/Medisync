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
                  <MaterialIcons name="medical-services" size={24} color="#3b82f6" />
                </View>
                <View style={styles.recordTitleContainer}>
                  <Text style={styles.recordTitle}>
                    {record.chief_complaint || 'Medical Record'}
                  </Text>
                  <View style={styles.recordMetaRow}>
                    <View style={styles.metaItem}>
                      <IconWrapper name="event" size={16} color="#64748b" />
                      <Text style={styles.metaText}>
                        {formatDate(record.visit_date)}
                      </Text>
                    </View>
                    {record.appointment_id && (
                      <View style={styles.metaItem}>
                        <IconWrapper name="calendar-today" size={16} color="#64748b" />
                        <Text style={styles.metaText}>Appt #{record.appointment_id}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>

            {/* Patient Information (if available) */}
            {patient && (patient.firstName || patient.address || patient.age) && (
              <View style={styles.patientCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Patient Information</Text>
                </View>
                <View style={styles.detailsGrid}>
                  {patient.firstName && (
                    <View style={styles.detailRow}>
                      <IconWrapper name="person" size={16} color="#64748b" />
                      <Text style={styles.detailLabel}>Name:</Text>
                      <Text style={styles.detailValue}>
                        {patient.firstName} {patient.lastName || ''}
                      </Text>
                    </View>
                  )}
                  {patient.age !== undefined && patient.age !== null && (
                    <View style={styles.detailRow}>
                      <IconWrapper name="cake" size={16} color="#64748b" />
                      <Text style={styles.detailLabel}>Age:</Text>
                      <Text style={styles.detailValue}>{patient.age} years old</Text>
                    </View>
                  )}
                  {patient.address && (
                    <View style={styles.detailRow}>
                      <IconWrapper name="location-on" size={16} color="#64748b" />
                      <Text style={styles.detailLabel}>Address:</Text>
                      <Text style={styles.detailValue}>{patient.address}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Chief Complaint */}
            {record.chief_complaint && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="info" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Chief Complaint</Text>
                </View>
                <Text style={styles.sectionContent}>{record.chief_complaint}</Text>
              </View>
            )}

            {/* Diagnosis */}
            {record.diagnosis && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="healing" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Diagnosis</Text>
                </View>
                <Text style={styles.sectionContent}>{record.diagnosis}</Text>
              </View>
            )}

            {/* Treatment/Prescription */}
            {record.treatment_prescription && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="medication" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Treatment/Prescription</Text>
                </View>
                <Text style={styles.sectionContent}>{record.treatment_prescription}</Text>
              </View>
            )}

            {/* Lab Requests */}
            {record.lab_requests && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="science" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Lab Requests</Text>
                </View>
                <Text style={styles.sectionContent}>{record.lab_requests}</Text>
              </View>
            )}

            {/* Additional Notes */}
            {record.notes && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="notes" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Additional Notes</Text>
                </View>
                <Text style={styles.sectionContent}>{record.notes}</Text>
              </View>
            )}

            {/* Document */}
            {record.document_url && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <IconWrapper name="attachment" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Attached Document</Text>
                </View>
                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={handleDocumentPress}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="description" size={20} color="#3b82f6" />
                  <Text style={styles.documentButtonText}>View Document</Text>
                  <MaterialIcons name="open-in-new" size={16} color="#3b82f6" />
                </TouchableOpacity>
              </View>
            )}

            {/* Metadata Footer */}
            <View style={styles.metadataCard}>
              <View style={styles.metadataRow}>
                <IconWrapper name="add-circle" size={16} color="#94a3b8" />
                <Text style={styles.metadataLabel}>Created:</Text>
                <Text style={styles.metadataValue}>
                  {formatDateTime(record.created_at)}
                </Text>
              </View>
              {record.updated_at && record.updated_at !== record.created_at && (
                <View style={styles.metadataRow}>
                  <IconWrapper name="edit" size={16} color="#94a3b8" />
                  <Text style={styles.metadataLabel}>Updated:</Text>
                  <Text style={styles.metadataValue}>
                    {formatDateTime(record.updated_at)}
                  </Text>
                </View>
              )}
            </View>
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
    padding: Platform.OS === 'web' ? 20 : 16,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: Platform.OS === 'web' ? '90%' : screenWidth - 32,
    maxWidth: 600,
    height: Platform.OS === 'web' ? '85%' : screenHeight * 0.85,
    maxHeight: Platform.OS === 'web' ? 700 : screenHeight * 0.85,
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
    backgroundColor: '#f9fafb',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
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
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  recordIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  recordTitleContainer: {
    flex: 1,
  },
  recordTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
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
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  patientCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  detailsGrid: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    minWidth: 80,
  },
  detailValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
    flex: 1,
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  sectionContent: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
    fontWeight: '400',
  },
  documentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  documentButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
    flex: 1,
  },
  metadataCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 12,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metadataLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    minWidth: 70,
  },
  metadataValue: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
});

