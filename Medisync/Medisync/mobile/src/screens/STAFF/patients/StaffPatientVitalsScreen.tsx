import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Patient } from '../../doctorscreen/patientstab/types/patient.types';
import { fetchPatientVitalsHistory, createPatientVitals, VitalsPayload } from '../../../services/staffService';
import VitalsModal from '../../doctorscreen/patientstab/components/VitalsModal';

export interface PatientVitalsHistoryItem extends VitalsPayload {
  id: string;
  patient_id: string;
  recorded_by_staff_id: string | null;
  recorded_at: string | null;
  created_at: string;
  updated_at: string;
  recorded_by_first_name?: string | null;
  recorded_by_last_name?: string | null;
  recorded_by_role?: string | null;
}

type RouteParams = {
  patient?: Patient;
};

type HistoryResponse = {
  vitals?: PatientVitalsHistoryItem[];
};

const formatRelativeTime = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks} wk${diffWeeks > 1 ? 's' : ''} ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} mo${diffMonths > 1 ? 's' : ''} ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} yr${diffYears > 1 ? 's' : ''} ago`;
};

type StaffPatientVitalsContentProps = {
  patient?: Patient;
  onBack?: () => void;
};

export function StaffPatientVitalsContent({ patient, onBack }: StaffPatientVitalsContentProps) {
  const [history, setHistory] = useState<PatientVitalsHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastOpacity = React.useRef(new Animated.Value(0)).current;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    Animated.sequence([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToastMessage(null);
    });
  }, [toastOpacity]);

  const patientName = useMemo(() => {
    if (!patient) return 'Unknown Patient';
    const first = patient.firstName || '';
    const last = patient.lastName || '';
    const name = `${first} ${last}`.trim();
    return name.length > 0 ? name : 'Unnamed Patient';
  }, [patient]);

  const loadVitals = useCallback(async (showSpinner: boolean = true) => {
    if (!patient?.id) {
      setHistory([]);
      setLoading(false);
      return;
    }

    if (showSpinner) {
      setLoading(true);
    }

    try {
      const response = (await fetchPatientVitalsHistory(patient.id)) as HistoryResponse;
      setHistory(response?.vitals ?? []);
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || error?.message || 'Failed to load vitals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [patient?.id]);

  useEffect(() => {
    loadVitals();
  }, [loadVitals]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadVitals(false);
  }, [loadVitals]);

  const handleSaveVitals = useCallback(async (payload: VitalsPayload) => {
    if (!patient?.id) return;
    try {
      setSaving(true);
      await createPatientVitals(patient.id, payload);
      setShowAddModal(false);
      await loadVitals();
      showToast('Vitals recorded successfully');
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || error?.message || 'Failed to record vitals');
    } finally {
      setSaving(false);
    }
  }, [patient?.id, loadVitals]);

  const renderVitalsItem = useCallback(({ item, index }: { item: PatientVitalsHistoryItem, index: number }) => {
    const recordedAt = item.recorded_at || item.created_at;
    const recordedDate = recordedAt ? new Date(recordedAt) : null;
    const formattedDate = recordedDate ? `${recordedDate.toLocaleDateString()} ${recordedDate.toLocaleTimeString()}` : 'Unknown time';
    const relativeTime = recordedDate ? formatRelativeTime(recordedDate) : null;

    const recorderName = [item.recorded_by_first_name, item.recorded_by_last_name]
      .filter(Boolean)
      .join(' ');

    const roleLabel = item.recorded_by_role && item.recorded_by_role.toUpperCase() !== 'STAFF'
      ? item.recorded_by_role
      : null;

    const prevItem = history[index + 1];

    const isFieldEdited = (field: keyof PatientVitalsHistoryItem) => {
      if (!prevItem) return false;
      const curr = item[field];
      const prev = prevItem[field];
      if (curr === prev) return false;
      if (curr == null && prev == null) return false;
      return String(curr) !== String(prev);
    };

    const measurementDetails: Array<{
      label: string;
      value?: number | null | string;
      unit?: string;
      icon: keyof typeof MaterialIcons.glyphMap;
      iconColor: string;
      iconBg: string;
      isEdited?: boolean;
    }> = [
        { label: 'Weight', value: item.weight_kg, unit: item.weight_kg != null ? 'kg' : undefined, icon: 'fitness-center', iconColor: '#2563eb', iconBg: 'rgba(37, 99, 235, 0.12)', isEdited: isFieldEdited('weight_kg') },
        { label: 'Height', value: item.height_cm, unit: item.height_cm != null ? 'cm' : undefined, icon: 'accessibility', iconColor: '#f97316', iconBg: 'rgba(249, 115, 22, 0.12)', isEdited: isFieldEdited('height_cm') },
        { 
          label: 'BMI', 
          value: (item.weight_kg && item.height_cm) 
            ? (item.weight_kg / Math.pow(item.height_cm / 100, 2)).toFixed(2) 
            : null, 
          icon: 'speed', 
          iconColor: '#8b5cf6', 
          iconBg: 'rgba(139, 92, 246, 0.12)', 
          isEdited: isFieldEdited('weight_kg') || isFieldEdited('height_cm') 
        },
        { label: 'Blood Pressure', value: item.systolic_bp != null && item.diastolic_bp != null ? `${item.systolic_bp}/${item.diastolic_bp}` : null, unit: item.systolic_bp != null && item.diastolic_bp != null ? 'mmHg' : undefined, icon: 'monitor-heart', iconColor: '#ec4899', iconBg: 'rgba(236, 72, 153, 0.12)', isEdited: isFieldEdited('systolic_bp') || isFieldEdited('diastolic_bp') },
        { label: 'Temperature', value: item.temperature_c, unit: item.temperature_c != null ? '°C' : undefined, icon: 'thermostat', iconColor: '#f59e0b', iconBg: 'rgba(245, 158, 11, 0.12)', isEdited: isFieldEdited('temperature_c') },
        { label: 'Heart Rate', value: item.heart_rate_bpm, unit: item.heart_rate_bpm != null ? 'bpm' : undefined, icon: 'favorite', iconColor: '#ef4444', iconBg: 'rgba(239, 68, 68, 0.12)', isEdited: isFieldEdited('heart_rate_bpm') },
        { label: 'Respiratory Rate', value: item.respiratory_rate_bpm, unit: item.respiratory_rate_bpm != null ? 'bpm' : undefined, icon: 'air', iconColor: '#0ea5e9', iconBg: 'rgba(14, 165, 233, 0.12)', isEdited: isFieldEdited('respiratory_rate_bpm') },
        { label: 'Oxygen Saturation', value: item.oxygen_saturation_pct, unit: item.oxygen_saturation_pct != null ? '%' : undefined, icon: 'water-drop', iconColor: '#10b981', iconBg: 'rgba(16, 185, 129, 0.12)', isEdited: isFieldEdited('oxygen_saturation_pct') },
        { label: 'Pain Scale', value: item.pain_scale, unit: item.pain_scale != null ? '/10' : undefined, icon: 'report-problem', iconColor: '#ef4444', iconBg: 'rgba(239, 68, 68, 0.12)', isEdited: isFieldEdited('pain_scale') },
        { label: 'Blood Glucose', value: item.blood_glucose, unit: item.blood_glucose != null ? 'mg/dL' : undefined, icon: 'bloodtype', iconColor: '#10b981', iconBg: 'rgba(16, 185, 129, 0.12)', isEdited: isFieldEdited('blood_glucose') },
      ];

    const metricsToDisplay = measurementDetails
      .filter(metric => metric.value !== null && metric.value !== undefined && metric.value !== '')

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>Recorded {formattedDate}</Text>
            {recorderName.length > 0 && (
              <View style={styles.cardSubtitleRow}>
                <Text style={styles.cardSubtitleLabel}>By</Text>
                <View style={styles.recorderBadge}>
                  <Text style={styles.recorderBadgeText}>{recorderName}</Text>
                </View>
                {roleLabel ? (
                  <Text style={styles.cardRoleText}>{roleLabel}</Text>
                ) : null}
                {relativeTime ? (
                  <View style={styles.cardTimeWrap}>
                    <Text style={styles.cardTimeText}>{relativeTime}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        </View>

        {metricsToDisplay.length > 0 ? (
          <View style={styles.metricsRow}>
            {metricsToDisplay.reduce<Array<Array<typeof metricsToDisplay[number]>>>((rows, metric, index) => {
              if (index % 2 === 0) {
                rows.push([metric]);
              } else {
                rows[rows.length - 1].push(metric);
              }
              return rows;
            }, []).map((row, rowIndex) => (
              <View key={`metric-row-${rowIndex}`} style={styles.metricRowGroup}>
                {row.map(metric => (
                  <View key={metric.label} style={styles.metricItem}>
                    <View style={[styles.metricIconWrap, { backgroundColor: metric.iconBg }]}>
                      <MaterialIcons name={metric.icon} size={14} color={metric.iconColor} />
                    </View>
                    <View style={styles.metricContent}>
                      <Text style={styles.metricLabel}>{metric.label}</Text>
                      <View style={styles.metricValueContainer}>
                        <Text style={styles.metricValue}>
                          {metric.value}
                          {metric.unit ? ` ${metric.unit}` : ''}
                        </Text>
                        {metric.isEdited && (
                          <View style={styles.editedBadge}>
                            <Text style={styles.editedText}>Edited</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
                {row.length === 1 ? <View style={styles.metricItemSpacer} /> : null}
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.summaryEmpty}>Tap to capture this patient's first vitals.</Text>
        )}

        {item.notes ? (
          <View style={styles.notesContainer}>
            <View style={styles.notesHeaderRow}>
              <Text style={styles.notesLabel}>Notes</Text>
              {isFieldEdited('notes') && (
                <View style={styles.editedBadge}>
                  <Text style={styles.editedText}>Edited</Text>
                </View>
              )}
            </View>
            <Text style={styles.notesText}>{item.notes}</Text>
          </View>
        ) : null}
      </View>
    );
  }, [history]);

  const keyExtractor = useCallback((item: PatientVitalsHistoryItem) => item.id, []);

  const emptyState = useMemo(() => (
    <View style={styles.emptyState}>
      <MaterialIcons name="monitor-heart" size={48} color="#94a3b8" />
      <Text style={styles.emptyStateTitle}>No vitals recorded yet</Text>
      <Text style={styles.emptyStateText}>
        Tap the Add button to record this patient's first set of vitals.
      </Text>
      <TouchableOpacity style={styles.primaryButton} onPress={() => setShowAddModal(true)}>
        <MaterialIcons name="add" size={20} color="#fff" />
        <Text style={styles.primaryButtonText}>Add Vitals</Text>
      </TouchableOpacity>
    </View>
  ), []);

  if (!patient) {
    return (
      <View style={styles.fallbackContainer}>
        <Text style={styles.fallbackText}>Patient information is unavailable.</Text>
        {onBack ? (
          <TouchableOpacity style={styles.secondaryButton} onPress={onBack}>
            <Text style={styles.secondaryButtonText}>Go Back</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {onBack ? (
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <MaterialIcons name="arrow-back" size={22} color="#2563eb" />
          </TouchableOpacity>
        ) : <View style={{ width: 40 }} />}
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{patientName}</Text>
          {patient.relationshipToUser && patient.relationshipToUser !== 'SELF' ? (
            <Text style={styles.headerSubtitle}>{patient.relationshipToUser}</Text>
          ) : null}
        </View>
        <TouchableOpacity style={styles.primaryButton} onPress={() => setShowAddModal(true)}>
          <MaterialIcons name="add" size={20} color="#fff" />
          <Text style={styles.primaryButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading vitals...</Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={keyExtractor}
          renderItem={renderVitalsItem}
          contentContainerStyle={history.length === 0 ? styles.listEmptyContent : styles.listContent}
          ListEmptyComponent={emptyState}
          refreshControl={(
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={["#2563eb"]} />
          )}
        />
      )}

      <VitalsModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        submitting={saving}
        patient={patient}
        onSubmit={handleSaveVitals}
      />

      {toastMessage && (
        <Animated.View style={[styles.toastContainer, { opacity: toastOpacity }]}>
          <View style={styles.toast}>
            <MaterialIcons name="check-circle" size={20} color="#fff" />
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </Animated.View>
      )}

    </View>
  );
}

export default function StaffPatientVitalsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const patient = (route?.params as RouteParams | undefined)?.patient;

  return (
    <StaffPatientVitalsContent
      patient={patient}
      onBack={navigation?.goBack ? () => navigation.goBack() : undefined}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
  },
  headerInfo: {
    flex: 1,
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#94a3b8',
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  cardSubtitleLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  recorderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  recorderBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1d4ed8',
    letterSpacing: 0.3,
  },
  cardRoleText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  cardTimeWrap: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.16)',
  },
  cardTimeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    width: '100%',
    marginBottom: 8,
  },
  metricRowGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 6,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexBasis: '48%',
    maxWidth: '48%',
  },
  metricIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricContent: {
    flex: 1,
    gap: 2,
  },
  metricItemSpacer: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  metricValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  summaryEmpty: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginVertical: 12,
  },
  notesContainer: {
    marginTop: 14,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  notesText: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 20,
  },
  notesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  editedBadge: {
    marginLeft: 6,
    backgroundColor: '#fff7ed',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ffedd5',
  },
  editedText: {
    fontSize: 9,
    color: '#c2410c',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalNotesText: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
  },
  modalContent: {
    paddingBottom: 24,
    gap: 16,
  },
  modalSection: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  modalSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3b82f6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalSectionValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  modalMeasurementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalMeasurementItem: {
    width: '47%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modalMeasurementLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  modalMeasurementValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0f172a',
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  fallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
  },
  fallbackText: {
    fontSize: 16,
    color: '#475569',
    textAlign: 'center',
  },
  toastContainer: {
    position: 'absolute',
    top: 100,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0ea5e9',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
