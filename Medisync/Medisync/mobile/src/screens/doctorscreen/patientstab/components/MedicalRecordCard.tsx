import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { MedicalRecord } from '../types/patient.types';
import { formatDate } from '../utils/date.utils';

interface PatientInfo {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  address?: string;
  age?: number;
}

interface MedicalRecordCardProps {
  record: MedicalRecord;
  patient?: PatientInfo;
  onPress?: () => void;
  onDocumentPress?: (documentUrl: string) => void;
}

const MedicalRecordCard: React.FC<MedicalRecordCardProps> = ({ record, patient, onPress, onDocumentPress }) => {
  const displayDate = formatDate(record.visit_date);
  const visitTime = useMemo(() => {
    if (!record.visit_date) return null;
    try {
      return new Date(record.visit_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return null;
    }
  }, [record.visit_date]);

  const doctorName = 'Dr. Maria Santos'; // TODO: Fetch from doctor_id if needed

  const summarySections = useMemo(() => {
    const sections: {
      key: string;
      label: string;
      value: string;
      icon: keyof typeof MaterialIcons.glyphMap;
      iconColor: string;
      iconBg: string;
    }[] = [];

    // Chief Complaint (Always priority)
    if (record.chief_complaint) {
      sections.push({
        key: 'complaint',
        label: 'Chief Complaint',
        value: record.chief_complaint,
        icon: 'forum',
        iconColor: '#6366f1',
        iconBg: 'rgba(99, 102, 241, 0.14)',
      });
    }

    // Assessment
    if (record.assessment) {
      sections.push({
        key: 'assessment',
        label: 'Assessment',
        value: record.assessment,
        icon: 'healing',
        iconColor: '#2563eb',
        iconBg: 'rgba(37, 99, 235, 0.12)',
      });
    }

    // Diagnosis / ICD Codes
    const icdText = record.diagnosis_icd_codes?.map(icd => 
      `${icd.code}${icd.description ? `: ${icd.description}` : ''}`
    ).join('\n');
    
    const diagnosisValue = [record.diagnosis, icdText].filter(Boolean).join('\n');
    
    if (diagnosisValue) {
      sections.push({
        key: 'diagnosis',
        label: 'Diagnosis',
        value: diagnosisValue,
        icon: 'assignment',
        iconColor: '#7c3aed',
        iconBg: 'rgba(124, 58, 237, 0.12)',
      });
    }

    // Subjective / Notes
    const notesText = record.subjective || record.notes;
    if (notesText) {
      sections.push({
        key: 'subjective',
        label: 'Subjective',
        value: notesText,
        icon: 'notes',
        iconColor: '#10b981',
        iconBg: 'rgba(16, 185, 129, 0.16)',
      });
    }

    // Medications
    const medsText = record.plan_medications || record.treatment_prescription;
    if (medsText) {
      sections.push({
        key: 'treatment',
        label: 'Medications',
        value: medsText,
        icon: 'medication',
        iconColor: '#0ea5e9',
        iconBg: 'rgba(14, 165, 233, 0.16)',
      });
    }

    // Laboratory Results
    const labText = record.lab_requests;
    if (labText) {
      sections.push({
        key: 'laboratory',
        label: 'Laboratory Results',
        value: labText,
        icon: 'science',
        iconColor: '#0369a1',
        iconBg: 'rgba(3, 105, 161, 0.14)',
      });
    }

    return sections;
  }, [record]);

  return (
    <TouchableOpacity
      style={styles.recordCard}
      activeOpacity={0.72}
      onPress={onPress}
    >
      <View style={styles.cardTopRow}>
        <View style={styles.cardIconWrap}>
          <MaterialIcons name="event-available" size={18} color="#2563eb" />
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.cardTitle}>{displayDate}</Text>
          {visitTime ? (
            <Text style={styles.cardSubtitle}>Visited at {visitTime}</Text>
          ) : null}
        </View>
        <View style={styles.doctorBadge}>
          <MaterialIcons name="medical-services" size={14} color="#1d4ed8" />
          <Text style={styles.doctorBadgeText} numberOfLines={1}>{doctorName}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.summaryContent}>
        {summarySections.length > 0 ? (
          summarySections.slice(0, 3).map(section => (
            <View key={section.key} style={styles.summaryRow}>
              <View style={[styles.summaryIconWrap, { backgroundColor: section.iconBg }]}>
                <MaterialIcons name={section.icon} size={16} color={section.iconColor} />
              </View>
              <View style={styles.summaryDetails}>
                <Text style={styles.summaryLabel}>{section.label}</Text>
                <Text style={styles.summaryValue} numberOfLines={3}>{section.value}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptySummaryText}>No details recorded for this visit.</Text>
        )}
      </View>

      <View style={styles.footerRow}>
        {((record.attachment_urls && record.attachment_urls.length > 0) || record.document_url) ? (
          <TouchableOpacity
            style={styles.documentChip}
            onPress={onDocumentPress ? () => onDocumentPress((record.attachment_urls && record.attachment_urls.length > 0) ? record.attachment_urls[0] : record.document_url!) : undefined}
            activeOpacity={0.8}
          >
            <MaterialIcons name="science" size={16} color="#1d4ed8" />
            <Text style={styles.documentChipText}>
              {(record.attachment_urls?.length || 0) + (record.document_url ? 1 : 0)} Lab Results
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.tapHint}>
          <MaterialIcons name="touch-app" size={16} color="#94a3b8" />
          <Text style={styles.tapHintText}>Tap card for full details</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.1,
  },
  cardSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  doctorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#eef2ff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    maxWidth: 160,
  },
  doctorBadgeText: {
    fontSize: 12,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 14,
  },
  summaryContent: {
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  summaryIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  summaryDetails: {
    flex: 1,
    paddingRight: 8,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0f172a',
    lineHeight: 20,
  },
  emptySummaryText: {
    fontSize: 13,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  footerRow: {
    marginTop: 12,
    alignItems: 'center',
  },
  documentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
    marginBottom: 8,
  },
  documentChipText: {
    fontSize: 12,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tapHintText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
});

export default React.memo(MedicalRecordCard);
