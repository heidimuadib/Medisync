import React from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import type { Patient } from '../types/patient.types';
import { fetchLatestPatientVitals } from '../../../../services/staffService';
import { useAuth } from '../../../../context/AuthContext';

type VitalsData = {
  weight_kg?: string;
  height_cm?: string;
  systolic_bp?: string;
  diastolic_bp?: string;
  temperature_c?: string;
  heart_rate_bpm?: string;
  respiratory_rate_bpm?: string;
  oxygen_saturation_pct?: string;
  pain_scale?: string;
  blood_glucose?: string;
  notes?: string;
};

interface VitalsModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    weight_kg?: number | null;
    height_cm?: number | null;
    systolic_bp?: number | null;
    diastolic_bp?: number | null;
    temperature_c?: number | null;
    heart_rate_bpm?: number | null;
    respiratory_rate_bpm?: number | null;
    oxygen_saturation_pct?: number | null;
    pain_scale?: number | null;
    blood_glucose?: number | null;
    notes?: string | null;
  }) => Promise<void>;
  submitting: boolean;
  patient?: Patient | null;
}

export default function VitalsModal({ visible, onClose, onSubmit, submitting, patient }: VitalsModalProps) {
  const { user } = useAuth();
  const [data, setData] = React.useState<VitalsData>({});
  const [showOptional, setShowOptional] = React.useState(false);
  const isDoctor = user?.role === 'DOCTOR';

  const parseNum = (v?: string) => {
    if (v === undefined || v === null) return null;
    const t = v.trim();
    if (t === '') return null;
    const n = Number(t);
    if (Number.isNaN(n)) return null;
    // For BP, 0 is invalid per DB constraints; send null instead
    if (n === 0) return null;
    return n;
  };

  const handleSave = async () => {
    const payload = {
      weight_kg: parseNum(data.weight_kg),
      height_cm: parseNum(data.height_cm),
      systolic_bp: parseNum(data.systolic_bp),
      diastolic_bp: parseNum(data.diastolic_bp),
      temperature_c: parseNum(data.temperature_c),
      heart_rate_bpm: parseNum(data.heart_rate_bpm),
      respiratory_rate_bpm: parseNum(data.respiratory_rate_bpm),
      oxygen_saturation_pct: parseNum(data.oxygen_saturation_pct),
      pain_scale: parseNum(data.pain_scale),
      blood_glucose: parseNum(data.blood_glucose),
      notes: data.notes?.trim() || null,
    };

    const anyProvided = Object.values(payload).some(v => v !== undefined && v !== null && `${v}`.toString().trim() !== '');
    if (!anyProvided) {
      Alert.alert('Error', 'Enter at least one vital or note');
      return;
    }

    // Validation matching database constraints
    if (payload.weight_kg != null && (payload.weight_kg < 0 || payload.weight_kg > 500)) {
      Alert.alert('Invalid Input', 'Weight must be between 0 and 500 kg');
      return;
    }
    if (payload.height_cm != null && (payload.height_cm < 0 || payload.height_cm > 300)) {
      Alert.alert('Invalid Input', 'Height must be between 0 and 300 cm');
      return;
    }
    if (payload.systolic_bp != null && (payload.systolic_bp < 50 || payload.systolic_bp > 300)) {
      Alert.alert('Invalid Input', 'Systolic BP must be between 50 and 300 mmHg');
      return;
    }
    if (payload.diastolic_bp != null && (payload.diastolic_bp < 30 || payload.diastolic_bp > 200)) {
      Alert.alert('Invalid Input', 'Diastolic BP must be between 30 and 200 mmHg');
      return;
    }
    if (payload.temperature_c != null && (payload.temperature_c < 30 || payload.temperature_c > 45)) {
      Alert.alert('Invalid Input', 'Temperature must be between 30°C and 45°C');
      return;
    }
    if (payload.heart_rate_bpm != null && (payload.heart_rate_bpm < 0 || payload.heart_rate_bpm > 300)) {
      Alert.alert('Invalid Input', 'Heart rate must be between 0 and 300 bpm');
      return;
    }
    if (payload.respiratory_rate_bpm != null && (payload.respiratory_rate_bpm < 0 || payload.respiratory_rate_bpm > 100)) {
      Alert.alert('Invalid Input', 'Respiratory rate must be between 0 and 100 bpm');
      return;
    }
    if (payload.oxygen_saturation_pct != null && (payload.oxygen_saturation_pct < 0 || payload.oxygen_saturation_pct > 100)) {
      Alert.alert('Invalid Input', 'Oxygen saturation must be between 0 and 100%');
      return;
    }
    if (payload.pain_scale != null && (payload.pain_scale < 0 || payload.pain_scale > 10)) {
      Alert.alert('Invalid Input', 'Pain scale must be between 0 and 10');
      return;
    }
    if (payload.blood_glucose != null && payload.blood_glucose < 0) {
      Alert.alert('Invalid Input', 'Blood glucose cannot be negative');
      return;
    }

    await onSubmit(payload);
    setData({});
  };

  const calculateBMI = () => {
    const w = parseFloat(data.weight_kg || '0');
    const h = parseFloat(data.height_cm || '0');
    if (w > 0 && h > 0) {
      const bmi = w / Math.pow(h / 100, 2);
      return bmi.toFixed(2);
    }
    return null;
  };

  const bmiValue = calculateBMI();
  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: '#2563eb' };
    if (bmi < 25) return { label: 'Normal', color: '#10b981' };
    if (bmi < 30) return { label: 'Overweight', color: '#f59e0b' };
    return { label: 'Obese', color: '#ef4444' };
  };

  React.useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!visible) return;
      if (!patient?.id) {
        setData({});
        return;
      }
      try {
        const res = await fetchLatestPatientVitals(patient.id);
        const v = res?.vitals;
        if (!cancelled) {
          if (v) {
            setData({
              weight_kg: v.weight_kg != null ? String(v.weight_kg) : '',
              height_cm: v.height_cm != null ? String(v.height_cm) : '',
              systolic_bp: v.systolic_bp != null ? String(v.systolic_bp) : '',
              diastolic_bp: v.diastolic_bp != null ? String(v.diastolic_bp) : '',
              temperature_c: v.temperature_c != null ? String(v.temperature_c) : '',
              heart_rate_bpm: v.heart_rate_bpm != null ? String(v.heart_rate_bpm) : '',
              respiratory_rate_bpm: v.respiratory_rate_bpm != null ? String(v.respiratory_rate_bpm) : '',
              oxygen_saturation_pct: v.oxygen_saturation_pct != null ? String(v.oxygen_saturation_pct) : '',
              pain_scale: v.pain_scale != null ? String(v.pain_scale) : '',
              blood_glucose: v.blood_glucose != null ? String(v.blood_glucose) : '',
              notes: '',
            });
          } else {
            setData({});
          }
        }
      } catch {
        // ignore
      }
    };
    load();
    return () => {
      cancelled = true;
      setShowOptional(false);
    };
  }, [visible, patient?.id]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{isDoctor ? 'Patient Vitals' : 'Record Vitals'}</Text>
          <TouchableOpacity 
            onPress={handleSave} 
            disabled={submitting || isDoctor}
            style={[styles.headerBtn, isDoctor && { opacity: 0 }]}
          >
            <Text style={[styles.saveText, (submitting || isDoctor) && styles.saveTextDisabled]}>
              {submitting ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.content}>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput 
                style={styles.input} 
                keyboardType="decimal-pad" 
                value={data.weight_kg || ''} 
                onChangeText={(t) => setData({ ...data, weight_kg: t })} 
                placeholder={isDoctor ? "Not recorded" : "e.g. 65.5"} 
                placeholderTextColor="#9ca3af" 
                editable={!isDoctor}
              />
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput 
                style={styles.input} 
                keyboardType="decimal-pad" 
                value={data.height_cm || ''} 
                onChangeText={(t) => setData({ ...data, height_cm: t })} 
                placeholder={isDoctor ? "Not recorded" : "e.g. 170"} 
                placeholderTextColor="#9ca3af" 
                editable={!isDoctor}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Body Mass Index (BMI)</Text>
            <View style={[styles.bmiBar, bmiValue && { borderLeftColor: getBMICategory(parseFloat(bmiValue)).color }]}>
              <View style={styles.bmiMain}>
                <Text style={[styles.bmiValueText, !bmiValue && { color: '#9ca3af', fontStyle: 'italic' }]}>
                  {bmiValue || 'Enter weight & height to calculate'}
                </Text>
                {bmiValue && (
                  <View style={[styles.bmiTag, { backgroundColor: getBMICategory(parseFloat(bmiValue)).color }]}>
                    <Text style={styles.bmiTagText}>{getBMICategory(parseFloat(bmiValue)).label}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Blood Pressure (mmHg)</Text>
            <View style={styles.bpRow}>
              <TextInput 
                style={[styles.input, { flex: 1 }]} 
                keyboardType="number-pad" 
                value={data.systolic_bp || ''} 
                onChangeText={(t) => setData({ ...data, systolic_bp: t })} 
                placeholder="Systolic" 
                placeholderTextColor="#9ca3af" 
                editable={!isDoctor}
              />
              <Text style={styles.bpSeparator}>/</Text>
              <TextInput 
                style={[styles.input, { flex: 1 }]} 
                keyboardType="number-pad" 
                value={data.diastolic_bp || ''} 
                onChangeText={(t) => setData({ ...data, diastolic_bp: t })} 
                placeholder="Diastolic" 
                placeholderTextColor="#9ca3af" 
                editable={!isDoctor}
              />
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Temperature (°C)</Text>
              <TextInput 
  style={styles.input} 
  keyboardType="decimal-pad" 
  value={data.temperature_c || ''} 
  onChangeText={(t) => setData({ ...data, temperature_c: t })} 
  placeholder={isDoctor ? "N/A" : "e.g. 37.2"} 
  placeholderTextColor="#9ca3af" 
  editable={!isDoctor}
/>
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Heart Rate (bpm)</Text>
              <TextInput 
  style={styles.input} 
  keyboardType="number-pad" 
  value={data.heart_rate_bpm || ''} 
  onChangeText={(t) => setData({ ...data, heart_rate_bpm: t })} 
  placeholder={isDoctor ? "N/A" : "e.g. 78"} 
  placeholderTextColor="#9ca3af" 
  editable={!isDoctor}
/>
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Respiratory Rate</Text>
              <TextInput 
  style={styles.input} 
  keyboardType="number-pad" 
  value={data.respiratory_rate_bpm || ''} 
  onChangeText={(t) => setData({ ...data, respiratory_rate_bpm: t })} 
  placeholder={isDoctor ? "N/A" : "e.g. 18"} 
  placeholderTextColor="#9ca3af" 
  editable={!isDoctor}
/>
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Oxygen Sat (%)</Text>
              <TextInput 
  style={styles.input} 
  keyboardType="decimal-pad" 
  value={data.oxygen_saturation_pct || ''} 
  onChangeText={(t) => setData({ ...data, oxygen_saturation_pct: t })} 
  placeholder={isDoctor ? "N/A" : "e.g. 98"} 
  placeholderTextColor="#9ca3af" 
  editable={!isDoctor}
/>
            </View>
          </View>
          
          {!isDoctor && (
            <TouchableOpacity 
              style={[styles.optionalToggle, showOptional && styles.optionalToggleActive]} 
              onPress={() => setShowOptional(!showOptional)}
            >
              <Text style={[styles.optionalToggleText, showOptional && styles.optionalToggleTextActive]}>
                {showOptional ? '- Hide Optional Clinical Inputs' : '+ Add Optional Clinical Inputs (Pain Scale, Glucose)'}
              </Text>
            </TouchableOpacity>
          )}

          {(showOptional || isDoctor) && (
            <>
              {(showOptional || data.pain_scale || data.blood_glucose) && (
                <Text style={styles.sectionLabel}>Optional Clinical Inputs</Text>
              )}
              <View style={styles.row2}>
                {(showOptional || data.pain_scale || isDoctor) && (
                  <View style={styles.inputGroupHalf}>
                    <Text style={styles.label}>Pain Scale (0-10)</Text>
                    <TextInput 
                      style={styles.input} 
                      keyboardType="number-pad" 
                      value={data.pain_scale || ''} 
                      onChangeText={(t) => setData({ ...data, pain_scale: t })} 
                      placeholder={isDoctor ? "N/A" : "e.g. 5"} 
                      placeholderTextColor="#9ca3af" 
                      editable={!isDoctor}
                    />
                  </View>
                )}
                {(showOptional || data.blood_glucose || isDoctor) && (
                  <View style={styles.inputGroupHalf}>
                    <Text style={styles.label}>Blood Glucose</Text>
                    <TextInput 
                      style={styles.input} 
                      keyboardType="decimal-pad" 
                      value={data.blood_glucose || ''} 
                      onChangeText={(t) => setData({ ...data, blood_glucose: t })} 
                      placeholder={isDoctor ? "N/A" : "e.g. 95"} 
                      placeholderTextColor="#9ca3af" 
                      editable={!isDoctor}
                    />
                  </View>
                )}
              </View>
            </>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput 
  style={[styles.input, styles.textArea]} 
  value={data.notes || ''} 
  onChangeText={(t) => setData({ ...data, notes: t })} 
  placeholder={isDoctor ? "No notes" : "Optional notes"} 
  placeholderTextColor="#9ca3af" 
  multiline 
  numberOfLines={4} 
  editable={!isDoctor}
/>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerBtn: { paddingVertical: 8 },
  cancelText: { fontSize: 16, color: '#6b7280' },
  title: { fontSize: 18, fontWeight: '600', color: '#111827' },
  saveText: { fontSize: 16, color: '#3b82f6', fontWeight: '600' },
  saveTextDisabled: { color: '#9ca3af' },
  patientInfo: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  patientName: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 2 },
  patientMeta: { fontSize: 13, color: '#6b7280' },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  inputGroup: { marginBottom: 16 },
  inputGroupHalf: { flex: 1, marginBottom: 16 },
  label: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 8 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: '#111827' },
  textArea: { height: 100, textAlignVertical: 'top' },
  row2: { flexDirection: 'row', gap: 12 },
  optionalToggle: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  optionalToggleActive: {
    backgroundColor: '#fff1f2',
    borderColor: '#ffe4e6',
  },
  optionalToggleText: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 14,
    textAlign: 'center',
  },
  optionalToggleTextActive: {
    color: '#dc2626',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
    marginTop: 4,
  },
  bmiBar: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 6,
    borderLeftColor: '#cbd5e1',
    padding: 16,
    marginBottom: 8,
  },
  bmiMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bmiValueText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  bmiTag: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bmiTagText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  bpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bpSeparator: {
    fontSize: 20,
    fontWeight: '600',
    color: '#9ca3af',
  },
});
