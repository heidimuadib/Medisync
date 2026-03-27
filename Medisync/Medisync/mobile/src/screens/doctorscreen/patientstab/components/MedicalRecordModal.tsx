import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import ICDAutocomplete from './ICDAutocomplete';

interface Vitals {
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
}

interface MedicalRecordData {
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan_diagnostics: string;
  plan_medications: string;
  plan_instructions: string;
  plan_notes: string;
  diagnosis_icd_codes: Array<{ code: string; description: string }>;
  vitals: Vitals;
  follow_up_date?: string;
  attachments: any[];
}

interface MedicalRecordModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (recordData: any, files: any[]) => Promise<void>;
  submitting: boolean;
  initialData?: Partial<MedicalRecordData>;
}

export default function MedicalRecordModal({
  visible,
  onClose,
  onSubmit,
  submitting,
  initialData,
}: MedicalRecordModalProps) {
  const [showOptionalVitals, setShowOptionalVitals] = useState(false);
  const [recordData, setRecordData] = useState<MedicalRecordData>({
    doctor_id: initialData?.doctor_id || '',
    appointment_id: initialData?.appointment_id || '',
    visit_date: initialData?.visit_date || new Date().toISOString().split('T')[0],
    chief_complaint: '',
    subjective: '',
    objective: '',
    assessment: '',
    plan_diagnostics: '',
    plan_medications: '',
    plan_instructions: '',
    plan_notes: '',
    diagnosis_icd_codes: [],
    vitals: {},
    follow_up_date: '',
    attachments: [],
  });

  const bmi = useMemo(() => {
    const w = parseFloat(recordData.vitals.weight_kg || '0');
    const h = parseFloat(recordData.vitals.height_cm || '0') / 100;
    if (w > 0 && h > 0) {
      return (w / (h * h)).toFixed(1);
    }
    return null;
  }, [recordData.vitals.weight_kg, recordData.vitals.height_cm]);

  const bmiInterpretation = useMemo(() => {
    if (!bmi) return null;
    const val = parseFloat(bmi);
    if (val < 18.5) return { text: 'Underweight', color: '#3b82f6' };
    if (val < 25) return { text: 'Normal', color: '#10b981' };
    if (val < 30) return { text: 'Overweight', color: '#f59e0b' };
    return { text: 'Obese', color: '#ef4444' };
  }, [bmi]);

  const handleSubmit = async () => {
    if (!recordData.chief_complaint.trim()) {
      Alert.alert('Error', 'Chief Complaint is required.');
      return;
    }
    
    // Prepare data for submission
    const submissionData = { ...recordData };
    const files = recordData.attachments;
    delete (submissionData as any).attachments;

    await onSubmit(submissionData, files);
    
    // Reset form after submit
    setRecordData({
      doctor_id: recordData.doctor_id,
      visit_date: new Date().toISOString().split('T')[0],
      chief_complaint: '',
      subjective: '',
      objective: '',
      assessment: '',
      plan_diagnostics: '',
      plan_medications: '',
      plan_instructions: '',
      plan_notes: '',
      diagnosis_icd_codes: [],
      vitals: {},
      follow_up_date: '',
      attachments: [],
    });
  };

  const pickFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        multiple: true,
      });

      if (!result.canceled) {
        setRecordData(prev => ({
          ...prev,
          attachments: [...prev.attachments, ...result.assets]
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick files');
    }
  };

  const removeAttachment = (index: number) => {
    setRecordData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  const updateVitals = (field: keyof Vitals, value: string) => {
    setRecordData(prev => ({
      ...prev,
      vitals: { ...prev.vitals, [field]: value }
    }));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
              <MaterialIcons name="close" size={24} color="#64748b" />
            </TouchableOpacity>
            <Text style={styles.title}>Consultation Record</Text>
            <TouchableOpacity 
              onPress={handleSubmit} 
              style={[styles.saveBtn, (!recordData.chief_complaint.trim() || submitting) && styles.saveBtnDisabled]}
              disabled={submitting || !recordData.chief_complaint.trim()}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
            {/* Quick Info */}
            <View style={styles.section}>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Visit Date</Text>
                  <TextInput
                    style={styles.input}
                    value={recordData.visit_date}
                    onChangeText={txt => setRecordData({ ...recordData, visit_date: txt })}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                  <Text style={styles.label}>Follow-up Date</Text>
                  <TextInput
                    style={styles.input}
                    value={recordData.follow_up_date}
                    onChangeText={txt => setRecordData({ ...recordData, follow_up_date: txt })}
                    placeholder="Optional (YYYY-MM-DD)"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Chief Complaint *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={recordData.chief_complaint}
                  onChangeText={txt => setRecordData({ ...recordData, chief_complaint: txt })}
                  placeholder="What is the main reason for visit?"
                  multiline
                />
              </View>
            </View>

            {/* Vitals Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Vitals & Measurements</Text>
              <View style={styles.grid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Weight (kg)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.weight_kg}
                    onChangeText={val => updateVitals('weight_kg', val)}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Height (cm)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.height_cm}
                    onChangeText={val => updateVitals('height_cm', val)}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>BMI</Text>
                  <View style={[styles.bmiBadge, { backgroundColor: bmiInterpretation?.color || '#f1f5f9' }]}>
                    <Text style={styles.bmiValue}>{bmi || '--'}</Text>
                    {bmiInterpretation && <Text style={styles.bmiText}>{bmiInterpretation.text}</Text>}
                  </View>
                </View>
              </View>

              <View style={styles.grid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>BP (mmHg)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput
                      style={[styles.gridInput, { flex: 1 }]}
                      keyboardType="numeric"
                      placeholder="Sys"
                      value={recordData.vitals.systolic_bp}
                      onChangeText={val => updateVitals('systolic_bp', val)}
                    />
                    <Text style={{ marginHorizontal: 4, color: '#94a3b8' }}>/</Text>
                    <TextInput
                      style={[styles.gridInput, { flex: 1 }]}
                      keyboardType="numeric"
                      placeholder="Dia"
                      value={recordData.vitals.diastolic_bp}
                      onChangeText={val => updateVitals('diastolic_bp', val)}
                    />
                  </View>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>HR (bpm)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.heart_rate_bpm}
                    onChangeText={val => updateVitals('heart_rate_bpm', val)}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>RR (b/min)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.respiratory_rate_bpm}
                    onChangeText={val => updateVitals('respiratory_rate_bpm', val)}
                  />
                </View>
              </View>

              <View style={styles.grid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Temp (°C)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.temperature_c}
                    onChangeText={val => updateVitals('temperature_c', val)}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>SpO2 (%)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.oxygen_saturation_pct}
                    onChangeText={val => updateVitals('oxygen_saturation_pct', val)}
                  />
                </View>
                <View style={styles.gridItem} />
              </View>

              <TouchableOpacity 
                style={styles.optionalToggle}
                onPress={() => setShowOptionalVitals(!showOptionalVitals)}
              >
                <MaterialIcons name={showOptionalVitals ? "remove" : "add"} size={18} color="#3b82f6" />
                <Text style={styles.optionalToggleText}>
                  {showOptionalVitals ? "Hide" : "Add"} Optional Clinical Inputs
                </Text>
              </TouchableOpacity>

              {showOptionalVitals && (
                <View style={[styles.grid, { marginTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 }]}>
                  <View style={styles.gridItem}>
                    <Text style={styles.gridLabel}>Pain Scale (0-10)</Text>
                    <TextInput
                      style={styles.gridInput}
                      keyboardType="numeric"
                      value={recordData.vitals.pain_scale}
                      onChangeText={val => updateVitals('pain_scale', val)}
                      placeholder="0-10"
                    />
                  </View>
                  <View style={styles.gridItem}>
                    <Text style={styles.gridLabel}>Blood Glucose</Text>
                    <TextInput
                      style={styles.gridInput}
                      keyboardType="numeric"
                      value={recordData.vitals.blood_glucose}
                      onChangeText={val => updateVitals('blood_glucose', val)}
                      placeholder="mg/dL"
                    />
                  </View>
                  <View style={styles.gridItem} />
                </View>
              )}
            </View>

            {/* SOAP Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Clinical (SOAP)</Text>
              
              <View style={styles.soapGroup}>
                <Text style={styles.soapLabel}>S: Subjective</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="History, symptoms reported by patient..."
                  value={recordData.subjective}
                  onChangeText={txt => setRecordData({ ...recordData, subjective: txt })}
                />
              </View>

              <View style={styles.soapGroup}>
                <Text style={styles.soapLabel}>O: Objective</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Physical findings, observations..."
                  value={recordData.objective}
                  onChangeText={txt => setRecordData({ ...recordData, objective: txt })}
                />
              </View>

              <View style={styles.nestedSection}>
                <Text style={styles.sectionTitle}>A: Assessment</Text>
                
                <ICDAutocomplete 
                  selectedCodes={recordData.diagnosis_icd_codes}
                  onSelect={(code) => setRecordData(prev => ({ 
                    ...prev, 
                    diagnosis_icd_codes: [...prev.diagnosis_icd_codes, code] 
                  }))}
                  onRemove={(code) => setRecordData(prev => ({
                    ...prev,
                    diagnosis_icd_codes: prev.diagnosis_icd_codes.filter(c => c.code !== code)
                  }))}
                />

                <View style={styles.soapGroup}>
                  <Text style={[styles.label, { marginTop: 16 }]}>Assessment Notes</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    multiline
                    placeholder="Clinical judgment, diagnostic summary, and reasoning..."
                    value={recordData.assessment}
                    onChangeText={txt => setRecordData({ ...recordData, assessment: txt })}
                  />
                </View>
              </View>
            </View>

            {/* Plan Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>P: Plan & Management</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Medications (Rx)</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Prescribed drugs, dosage, frequency"
                  value={recordData.plan_medications}
                  onChangeText={txt => setRecordData({ ...recordData, plan_medications: txt })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Diagnostics/Labs</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Requested tests (CBC, X-Ray, etc.)"
                  value={recordData.plan_diagnostics}
                  onChangeText={txt => setRecordData({ ...recordData, plan_diagnostics: txt })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Special Instructions</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Follow-up instructions, diet, exercise..."
                  value={recordData.plan_instructions}
                  onChangeText={txt => setRecordData({ ...recordData, plan_instructions: txt })}
                />
              </View>
            </View>

            {/* Attachments Section */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Attachments</Text>
                <TouchableOpacity style={styles.addAttachBtn} onPress={pickFiles}>
                  <MaterialIcons name="attach-file" size={20} color="#3b82f6" />
                  <Text style={styles.addAttachText}>Add Files</Text>
                </TouchableOpacity>
              </View>

              {recordData.attachments.length > 0 && (
                <View style={styles.attachmentList}>
                  {recordData.attachments.map((file, idx) => (
                    <View key={idx} style={styles.attachmentItem}>
                      <MaterialIcons name={file.mimeType?.includes('image') ? 'image' : 'description'} size={24} color="#64748b" />
                      <Text style={styles.attachmentName} numberOfLines={1}>{file.name}</Text>
                      <TouchableOpacity onPress={() => removeAttachment(idx)}>
                        <MaterialIcons name="cancel" size={20} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={{ height: 100 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: { paddingTop: 44 + 8 }, // Status bar padding
      android: { paddingTop: 8 },
    }),
  },
  headerBtn: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  saveBtn: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 70,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  saveBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  nestedSection: {
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0f172a',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  textAreaSm: {
    height: 60,
    textAlignVertical: 'top',
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  gridItem: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  gridInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0f172a',
  },
  bmiBadge: {
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 6,
  },
  bmiValue: {
    fontWeight: '800',
    color: '#ffffff',
    fontSize: 14,
  },
  bmiText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  soapGroup: {
    marginBottom: 20,
  },
  soapLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3b82f6',
    marginBottom: 6,
  },
  addAttachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addAttachText: {
    color: '#3b82f6',
    fontWeight: '600',
    fontSize: 14,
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
    gap: 12,
  },
  attachmentName: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
  },
  optionalToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  optionalToggleText: {
    color: '#3b82f6',
    fontWeight: '600',
    fontSize: 13,
  },
});

