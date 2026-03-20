import React from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import type { Patient } from '../types/patient.types';
import { fetchLatestPatientVitals } from '../../../../services/staffService';

type VitalsData = {
  weight_kg?: string;
  height_cm?: string;
  systolic_bp?: string;
  diastolic_bp?: string;
  temperature_c?: string;
  heart_rate_bpm?: string;
  respiratory_rate_bpm?: string;
  oxygen_saturation_pct?: string;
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
    notes?: string | null;
  }) => Promise<void>;
  submitting: boolean;
  patient?: Patient | null;
}

export default function VitalsModal({ visible, onClose, onSubmit, submitting, patient }: VitalsModalProps) {
  const [data, setData] = React.useState<VitalsData>({});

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

    await onSubmit(payload);
    setData({});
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
    };
  }, [visible, patient?.id]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Record Vitals</Text>
          <TouchableOpacity style={styles.headerBtn} onPress={handleSave} disabled={submitting}>
            <Text style={[styles.saveText, submitting && styles.saveTextDisabled]}>{submitting ? 'Saving...' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.content}>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" value={data.weight_kg || ''} onChangeText={(t) => setData({ ...data, weight_kg: t })} placeholder="e.g. 65.5" placeholderTextColor="#9ca3af" />
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" value={data.height_cm || ''} onChangeText={(t) => setData({ ...data, height_cm: t })} placeholder="e.g. 170" placeholderTextColor="#9ca3af" />
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Systolic BP</Text>
              <TextInput style={styles.input} keyboardType="number-pad" value={data.systolic_bp || ''} onChangeText={(t) => setData({ ...data, systolic_bp: t })} placeholder="e.g. 120" placeholderTextColor="#9ca3af" />
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Diastolic BP</Text>
              <TextInput style={styles.input} keyboardType="number-pad" value={data.diastolic_bp || ''} onChangeText={(t) => setData({ ...data, diastolic_bp: t })} placeholder="e.g. 80" placeholderTextColor="#9ca3af" />
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Temperature (°C)</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" value={data.temperature_c || ''} onChangeText={(t) => setData({ ...data, temperature_c: t })} placeholder="e.g. 37.2" placeholderTextColor="#9ca3af" />
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Heart Rate (bpm)</Text>
              <TextInput style={styles.input} keyboardType="number-pad" value={data.heart_rate_bpm || ''} onChangeText={(t) => setData({ ...data, heart_rate_bpm: t })} placeholder="e.g. 78" placeholderTextColor="#9ca3af" />
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Respiratory Rate</Text>
              <TextInput style={styles.input} keyboardType="number-pad" value={data.respiratory_rate_bpm || ''} onChangeText={(t) => setData({ ...data, respiratory_rate_bpm: t })} placeholder="e.g. 18" placeholderTextColor="#9ca3af" />
            </View>
            <View style={styles.inputGroupHalf}>
              <Text style={styles.label}>Oxygen Sat (%)</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" value={data.oxygen_saturation_pct || ''} onChangeText={(t) => setData({ ...data, oxygen_saturation_pct: t })} placeholder="e.g. 98" placeholderTextColor="#9ca3af" />
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput style={[styles.input, styles.textArea]} value={data.notes || ''} onChangeText={(t) => setData({ ...data, notes: t })} placeholder="Optional notes" placeholderTextColor="#9ca3af" multiline numberOfLines={4} />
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
});
