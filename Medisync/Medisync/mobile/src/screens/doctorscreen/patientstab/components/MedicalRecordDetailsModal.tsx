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

  const handlePrint = () => {
    if (Platform.OS === 'web') {
      window.print();
    }
  };

  const visitDateLabel = record.visit_date ? formatDate(record.visit_date) : 'Not specified';
  const visitTimeLabel = record.created_at
    ? new Date(record.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.headerSection}>
            <View style={styles.headerContent}>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>Encounter Record</Text>
                <Text style={styles.headerSubtitle}>{visitDateLabel} {visitTimeLabel ? ` @ ${visitTimeLabel}` : ''}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {Platform.OS === 'web' && (
                  <TouchableOpacity onPress={handlePrint} style={styles.printButton}>
                    <MaterialIcons name="print" size={20} color="#3b82f6" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <MaterialIcons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            {/* Header / Chief Complaint */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <MaterialIcons name="psychology" size={20} color="#3b82f6" />
                <Text style={styles.sectionTitle}>Chief Complaint</Text>
              </View>
              <Text style={styles.sectionContent}>{record.chief_complaint || 'No complaint recorded.'}</Text>
            </View>

            {/* Vitals Summary */}
            {(record as any).vitals && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="speed" size={20} color="#10b981" />
                  <Text style={styles.sectionTitle}>Vitals</Text>
                </View>
                <View style={styles.vitalsGrid}>
                  {Object.entries((record as any).vitals).map(([key, value]) => {
                    if (!value) return null;
                    const label = key.replace(/_/g, ' ').toUpperCase();
                    return (
                      <View key={key} style={styles.vitalsItem}>
                        <Text style={styles.vitalsValue}>{value as string}</Text>
                        <Text style={styles.vitalsLabel}>{label}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* SOAP Sections */}
            <View style={styles.sectionCard}>
              <View style={styles.soapSection}>
                <Text style={styles.soapLabel}>SUBJECTIVE</Text>
                <Text style={styles.soapText}>{record.subjective || record.notes || 'None'}</Text>
              </View>
              <View style={styles.soapSection}>
                <Text style={styles.soapLabel}>OBJECTIVE</Text>
                <Text style={styles.soapText}>{record.objective || 'None recorded.'}</Text>
              </View>
              <View style={styles.soapSection}>
                <Text style={styles.soapLabel}>ASSESSMENT / DIAGNOSIS</Text>
                <Text style={styles.soapText}>{record.assessment || record.diagnosis || 'None recorded.'}</Text>
                
                {record.diagnosis_icd_codes && record.diagnosis_icd_codes.length > 0 && (
                  <View style={styles.icdList}>
                    {record.diagnosis_icd_codes.map((icd, idx) => (
                      <View key={idx} style={styles.icdChip}>
                        <Text style={styles.icdChipText}>
                          <Text style={{ fontWeight: '700' }}>{icd.code}:</Text> {icd.description}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {/* Plan Sections */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <MaterialIcons name="assignment" size={20} color="#f59e0b" />
                <Text style={styles.sectionTitle}>Plan & Management</Text>
              </View>

              <View style={styles.planSection}>
                <Text style={styles.planLabel}>Medications:</Text>
                <Text style={styles.planText}>{record.plan_medications || record.treatment_prescription || 'None'}</Text>
              </View>

              <View style={styles.planSection}>
                <Text style={styles.planLabel}>Diagnostics:</Text>
                <Text style={styles.planText}>{record.plan_diagnostics || record.lab_requests || 'None'}</Text>
              </View>

              <View style={styles.planSection}>
                <Text style={styles.planLabel}>Instructions:</Text>
                <Text style={styles.planText}>{record.plan_instructions || 'None'}</Text>
              </View>
            </View>

            {/* Attachments */}
            {record.attachment_urls && record.attachment_urls.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="attach-file" size={20} color="#64748b" />
                  <Text style={styles.sectionTitle}>Attachments ({record.attachment_urls.length})</Text>
                </View>
                <View style={styles.attachmentList}>
                  {record.attachment_urls.map((url, idx) => (
                    <TouchableOpacity 
                      key={idx} 
                      style={styles.attachmentItem}
                      onPress={() => Linking.openURL(url)}
                    >
                      <MaterialIcons name="description" size={20} color="#3b82f6" />
                      <Text style={styles.attachmentLink} numberOfLines={1}>
                        Result Attachment {idx + 1}
                      </Text>
                      <MaterialIcons name="open-in-new" size={16} color="#94a3b8" />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Single Document (Legacy) */}
            {!(record.attachment_urls && record.attachment_urls.length > 0) && (record as any).document_url && (
              <TouchableOpacity 
                style={styles.legacyDocBtn}
                onPress={() => Linking.openURL((record as any).document_url)}
              >
                <MaterialIcons name="description" size={20} color="#3b82f6" />
                <Text style={styles.legacyDocText}>View Attached Document</Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 600,
    height: '90%',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.25, shadowRadius: 16 },
      android: { elevation: 20 },
      web: { boxShadow: '0 12px 40px rgba(0,0,0,0.2)' }
    }),
  },
  headerSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  printButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionContent: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 22,
  },
  vitalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vitalsItem: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dcfce7',
    minWidth: 80,
    alignItems: 'center',
  },
  vitalsValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#166534',
  },
  vitalsLabel: {
    fontSize: 9,
    color: '#15803d',
    fontWeight: '700',
    marginTop: 2,
  },
  soapSection: {
    marginBottom: 20,
  },
  soapLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#3b82f6',
    marginBottom: 6,
    letterSpacing: 1,
  },
  soapText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  icdList: {
    marginTop: 12,
    gap: 8,
  },
  icdChip: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  icdChipText: {
    fontSize: 12,
    color: '#1e40af',
  },
  planSection: {
    marginBottom: 12,
  },
  planLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400e',
    marginBottom: 4,
  },
  planText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  attachmentList: {
    gap: 8,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  attachmentLink: {
    flex: 1,
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  legacyDocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  legacyDocText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3b82f6',
  },
});

