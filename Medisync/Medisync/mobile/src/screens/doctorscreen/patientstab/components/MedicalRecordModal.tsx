import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  StatusBar,
  Image,
  Linking,
  Pressable,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { fetchLatestPatientVitals } from '../../../../services/staffService';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import dayjs from 'dayjs';
import { Calendar } from 'react-native-calendars';
import Svg, { Circle, Path } from 'react-native-svg';
import ICDAutocomplete from './ICDAutocomplete';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { fetchPatientMedicalRecords, fetchPatientAppointments } from '../../../../services/doctorService';
import { Asset } from 'expo-asset';
import { getBackendUrl } from '../../../../utils/networkConfig';

const API_URL = getBackendUrl();

// Logo is resolved at runtime in handlePrintPrescription via canvas (web) or Asset.downloadAsync (native)
const clinicLogoPng = require('../../../../../assets/clinic_logo.png');

interface Vitals {
  id?: string;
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
  vitals_id?: string;
  visit_date: string;
  visit_time?: string;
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
  patient?: any;
  initialData?: Partial<MedicalRecordData> & { record_id?: string; attachment_urls?: string[]; document_url?: string };
  recordHistory?: any[]; // Passed to view previous follow-ups
}

export default function MedicalRecordModal({
  visible,
  onClose,
  onSubmit,
  submitting,
  patient,
  initialData,
  recordHistory,
}: MedicalRecordModalProps) {
  const { user } = useAuth();
  const { socket } = useSocket();

  useEffect(() => {
    if (visible && patient?.id) {
      console.log('[MedicalRecordModal] Modal opened for patient:', patient.id);
      const loadInitialVitals = async () => {
        try {
          const data = await fetchLatestPatientVitals(patient.id);
          console.log('[MedicalRecordModal] Initial vitals fetch result for patient', patient.id, ':', data);
          if (data && data.vitals) {
            const v = data.vitals;
            setRecordData(prev => ({
              ...prev,
              vitals_id: v.id ? String(v.id) : '',
              vitals: {
                ...prev.vitals,
                id: v.id ? String(v.id) : '',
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
              }
            }));
            if (v.pain_scale != null || v.blood_glucose != null) {
              setShowOptionalVitals(true);
            }
          } else {
            console.log('[MedicalRecordModal] No vitals found in initial fetch');
          }
        } catch (error) {
          console.error('[MedicalRecordModal] Error fetching initial vitals:', error);
        }
      };
      loadInitialVitals();
    }
  }, [visible, patient?.id]);

  useEffect(() => {
    if (!socket || !visible || !patient?.id) return;

    const handleVitalsUpdate = (payload: any) => {
      if (String(payload.patientId) === String(patient.id)) {
        console.log('[MedicalRecordModal] Real-time vitals update received:', payload.vitals);
        const v = payload.vitals;
        
        setRecordData(prev => ({
          ...prev,
          vitals_id: v.id ? String(v.id) : '',
          vitals: {
            ...prev.vitals,
            id: v.id ? String(v.id) : '',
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
            notes: v.notes != null ? v.notes : '',
          }
        }));

        if (v.pain_scale != null || v.blood_glucose != null) {
          setShowOptionalVitals(true);
        }
      }
    };

    socket.on('patient:vitals_recorded', handleVitalsUpdate);
    return () => {
      socket.off('patient:vitals_recorded', handleVitalsUpdate);
    };
  }, [socket, visible, patient?.id]);

  // Initialize form with defaults (Always empty for clinical fields as per rule)
  useEffect(() => {
    if (visible) {
      setShowHistory(false); // Reset history accordion toggle
      // Form always starts empty for clinical fields.
      // We only maintain the doctor_id and default visit info.
      const isEditing = !!initialData?.record_id;
      setEditingRecordId(initialData?.record_id || null);
      
      setRecordData(prev => ({
        ...prev,
        record_id: initialData?.record_id || '', // Maintain the ID for threading
        vitals_id: initialData?.vitals_id || prev.vitals_id || '',
        doctor_id: user?.id || '',
        visit_date: dayjs().format('YYYY-MM-DD'),
        visit_time: dayjs().format('hh:mm A'),
        chief_complaint: '',
        subjective: '',
        objective: '',
        assessment: '',
        plan_diagnostics: '',
        plan_medications: '',
        plan_instructions: '',
        plan_notes: '',
        diagnosis_icd_codes: [],
        vitals: prev.vitals, // Keep vitals from staff entry
        follow_up_date: '',
        attachments: [],
      }));
    }
  }, [visible, user?.id, initialData]);

  const doctorFullName = (user?.role === 'DOCTOR' && user.first_name)
    ? `DR. ${user.first_name.toUpperCase()} ${user.last_name ? user.last_name.toUpperCase() : ''}`.trim() 
    : 'DR. JONAH CHRISTI MIÑOZA-ANCOG';
  const doctorSpecialization = 'Diplomate, Family and Community Medicine';
  const doctorLicense = (user as any)?.license_number || '0154574';
  const doctorPtr = (user as any)?.ptr || '1787609 ';

  const [showOptionalVitals, setShowOptionalVitals] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible && patient?.id) {
      // Handle the record ID threading:
      // If we have initialData (clicked a card), we use its ID.
      // Otherwise (clicked Add), it stays null for a new card.
      if (initialData?.record_id) {
        setEditingRecordId(initialData.record_id);
      } else {
        setEditingRecordId(null);
      }
    }
  }, [visible, patient?.id, initialData]);

  const [recordData, setRecordData] = useState<MedicalRecordData>({
    doctor_id: user?.id || '',
    appointment_id: '',
    vitals_id: '',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
    chief_complaint: '',
    subjective: '',
    objective: '',
    assessment: '',
    plan_diagnostics: '',
    plan_medications: '',
    plan_instructions: '',
    plan_notes: '',
    diagnosis_icd_codes: [],
    vitals: {
      weight_kg: '',
      height_cm: '',
      systolic_bp: '',
      diastolic_bp: '',
      temperature_c: '',
      heart_rate_bpm: '',
      respiratory_rate_bpm: '',
      oxygen_saturation_pct: '',
      pain_scale: '',
      blood_glucose: '',
    },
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

  const [patientAllAppointments, setPatientAllAppointments] = useState<any[]>([]);
  const [dateConflict, setDateConflict] = useState<{ type: 'HISTORY' | 'FUTURE'; date: string } | null>(null);

  // Real-time conflict detection
  useEffect(() => {
    if (recordData.follow_up_date) {
      const selectedDate = dayjs(recordData.follow_up_date).format('YYYY-MM-DD');
      
      const historyConflict = recordHistory?.some(rec => 
        dayjs(rec.visit_date).format('YYYY-MM-DD') === selectedDate
      );

      const futureConflict = patientAllAppointments?.some(app => 
         dayjs(app.visit_date || app.appointment_date).format('YYYY-MM-DD') === selectedDate && 
         app.status !== 'CANCELLED'
      );

      if (historyConflict) {
        setDateConflict({ type: 'HISTORY', date: selectedDate });
      } else if (futureConflict) {
        setDateConflict({ type: 'FUTURE', date: selectedDate });
      } else {
        setDateConflict(null);
      }
    } else {
      setDateConflict(null);
    }
  }, [recordData.follow_up_date, recordHistory, patientAllAppointments]);

  useEffect(() => {
    const loadAllAppointments = async () => {
      if (visible && patient?.id) {
        try {
          const apps = await fetchPatientAppointments(patient.id);
          setPatientAllAppointments(apps || []);
        } catch (error) {
          console.error('[MedicalRecordModal] Error fetching patient appointments:', error);
        }
      }
    };
    loadAllAppointments();
  }, [visible, patient?.id]);

  const handleSubmit = async () => {
    if (!recordData.chief_complaint.trim()) {
      Alert.alert('Required', 'Please enter a Chief Complaint.');
      return;
    }

    // [VALIDATION] Check for duplicate patient appointments
    if (dateConflict) {
      Alert.alert(
        'Appointment Conflict',
        `Patient already has a ${dateConflict.type === 'HISTORY' ? 'medical record' : 'scheduled appointment'} on ${dayjs(dateConflict.date).format('MMMM DD, YYYY')}. Please choose a different date.`,
        [{ text: 'OK' }]
      );
      return;
    }

    // Prepare data for submission
    const { attachments, ...rest } = recordData;
    const submissionData = {
      ...rest,
      record_id: editingRecordId
    };

    try {
      await onSubmit(submissionData, attachments);
      onClose();
      
      // Reset form after submit
      setRecordData({
        doctor_id: user?.id || '',
        vitals_id: '',
        visit_date: dayjs().format('YYYY-MM-DD'),
        visit_time: dayjs().format('hh:mm A'),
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
    } catch (error) {
      console.error('Error submitting medical record:', error);
      Alert.alert('Error', 'Failed to save medical record.');
    }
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

  const [selectedPreviewUri, setSelectedPreviewUri] = useState<string | null>(null);
  const [prescriptionMode, setPrescriptionMode] = useState<'LABS' | 'RX' | null>(null);
  const [printFontSize, setPrintFontSize] = useState(11);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const calculateAge = (dob?: string) => {
    if (!dob) return '____';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  const handlePrintPrescription = async (modeOverride?: 'LABS' | 'RX', specificData?: any) => {
    const mode = modeOverride || prescriptionMode || 'RX';
    const data = specificData || recordData;
    const printDate = specificData ? dayjs(specificData.visit_date).format('MMM DD, YYYY') : dayjs().format('MMM DD, YYYY');
    
    // Resolve logo as a base64 data URI for the print template
    let logoUri = '';
    try {
      const asset = Asset.fromModule(clinicLogoPng);
      if (Platform.OS === 'web') {
        // On web, fetch the image as a blob and convert to base64 data URI
        const imgUrl = asset.uri;
        console.log('[Print] Resolving logo from URL:', imgUrl);
        const response = await fetch(imgUrl);
        const blob = await response.blob();
        logoUri = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            console.log('[Print] Logo base64 resolved, length:', (reader.result as string)?.length);
            resolve(reader.result as string);
          };
          reader.onerror = () => {
            console.error('[Print] FileReader error');
            resolve('');
          };
          reader.readAsDataURL(blob);
        });
      } else {
        // On native, download the asset and use its local URI
        if (!asset.localUri) await asset.downloadAsync();
        logoUri = asset.localUri || asset.uri;
      }
    } catch (error) {
      console.error('[MedicalRecordModal] Failed to resolve clinic logo for print:', error);
    }

    const html = `
      <html>
        <head>
          <style>
            @page { size: 148mm 210mm; margin: 8mm; }
            * { box-sizing: border-box; }
            html, body { height: 100%; margin: 0; padding: 0; overflow: hidden; }
            body { font-family: 'serif'; padding: 10px; color: black; line-height: 1.25; font-size: 11px; display: flex; flex-direction: column; }
            .header { text-align: center; margin-bottom: 6px; flex-shrink: 0; }
            .doctor-name { font-size: 13px; font-weight: bold; text-transform: uppercase; margin: 0; }
            .qualification { font-size: 9px; font-style: italic; margin-top: 1px; }
            .divider { border-bottom: 2px solid black; margin: 4px 0 8px 0; flex-shrink: 0; }
            .content { flex: 1; position: relative; margin-top: 6px; overflow: hidden; }
            .rx { font-size: 26px; position: absolute; left: 0; top: 0; font-family: 'serif'; }
            .notes { margin-left: 32px; margin-top: 14px; font-size: ${printFontSize}px; }
            .section-label { font-weight: bold; text-decoration: underline; margin-top: 8px; font-size: ${printFontSize}px; }
            .footer { margin-top: auto; font-size: 10px; flex-shrink: 0; page-break-inside: avoid; }
            .signature-block { display: flex; justify-content: flex-end; margin-top: 10px; }
            .signature { text-align: left; padding-top: 4px; }
            .signature-name { font-weight: bold; white-space: nowrap; font-size: 10px; text-transform: uppercase; }
          </style>
        </head>
        <body>
          <div class="header" style="position: relative; display: flex; align-items: center; justify-content: center; min-height: 60px; margin-bottom: 6px;">
            <img src="${logoUri}" style="position: absolute; left: 0; width: 60px; height: 60px; object-fit: contain;" />
            <div style="text-align: center;">
              <h1 class="doctor-name">${doctorFullName}</h1>
              <div class="qualification">${doctorSpecialization}</div>
            </div>
          </div>
          <div class="divider"></div>
          <div style="display: flex; flex-direction: column; width: 100%; font-size: 12px; margin-bottom: 10px;">
            <div style="display: flex; flex-direction: row; margin-bottom: 12px; width: 100%;">
               <div style="width: 58%; display: flex; align-items: flex-end; padding-right: 12px; box-sizing: border-box;">
                  <span style="font-weight: bold; width: 65px; flex-shrink: 0;">Name:</span>
                  <div style="flex: 1; border-bottom: 1px solid black; padding-bottom: 1px; min-height: 16px;">${patient?.firstName || ''} ${patient?.lastName || ''}</div>
               </div>
               <div style="width: 23%; display: flex; align-items: flex-end; padding-right: 12px; box-sizing: border-box;">
                  <span style="font-weight: bold; margin-right: 6px;">Age:</span>
                  <div style="flex: 1; border-bottom: 1px solid black; padding-bottom: 1px; min-height: 16px;">${calculateAge(patient?.dateOfBirth)}</div>
               </div>
               <div style="width: 19%; display: flex; align-items: flex-end; box-sizing: border-box;">
                  <span style="font-weight: bold; margin-right: 6px;">Sex:</span>
                  <div style="flex: 1; border-bottom: 1px solid black; padding-bottom: 1px; min-height: 16px;">${patient?.gender ? (patient.gender.toLowerCase().startsWith('f') ? 'Female' : 'Male') : ''}</div>
               </div>
            </div>
            <div style="display: flex; flex-direction: row; width: 100%;">
               <div style="width: 58%; display: flex; align-items: flex-end; padding-right: 12px; box-sizing: border-box;">
                  <span style="font-weight: bold; width: 65px; flex-shrink: 0;">Address:</span>
                  <div style="flex: 1; border-bottom: 1px solid black; padding-bottom: 1px; min-height: 16px;">${patient?.address || ''}</div>
               </div>
               <div style="width: 42%; display: flex; align-items: flex-end; box-sizing: border-box;">
                  <span style="font-weight: bold; margin-right: 6px;">Date:</span>
                  <div style="flex: 1; border-bottom: 1px solid black; padding-bottom: 1px; min-height: 16px;">${printDate}</div>
               </div>
            </div>
          </div>
          <div class="content">
            <div class="rx">℞</div>
            <div class="notes">
              ${mode === 'LABS' && data.plan_diagnostics ? `
                <div class="section-label">DIAGNOSTICS:</div>
                <div style="margin-top: 8px; white-space: pre-wrap;">${data.plan_diagnostics}</div>
              ` : ''}
              ${mode === 'RX' && data.plan_medications ? `
                <div class="section-label">MEDICATIONS:</div>
                <div style="margin-top: 8px; white-space: pre-wrap;">${data.plan_medications}</div>
              ` : ''}
              ${mode === 'RX' && data.plan_instructions ? `
                <div class="section-label">SPECIAL INSTRUCTIONS:</div>
                <div style="margin-top: 8px; white-space: pre-wrap;">${data.plan_instructions}</div>
              ` : ''}
            </div>
          </div>
          <div class="footer">
            <div style="margin-bottom: 8px; font-weight: bold;">Next Follow Up:</div>
            <div style="border-bottom: 1px solid black; padding-bottom: 2px; width: 220px; margin-bottom: 12px;">
               ${data.follow_up_date ? dayjs(data.follow_up_date).format('MMM DD, YYYY') : ' '}
            </div>
            <div class="signature-block">
              <div class="signature">
                <div class="signature-name">${doctorFullName}</div>
                <b>Licence No. ${doctorLicense}</b><br>
                <b>PTR No. ${doctorPtr}</b>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;
    if (Platform.OS === 'web') {
      // On web, use native browser print - expo-print doesn't handle images well
      const printWindow = window.open('', '_blank', 'width=600,height=800');
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        // Wait for all images to load before printing
        const imgs = printWindow.document.querySelectorAll('img');
        const waitAndPrint = () => {
          setTimeout(() => {
            printWindow.focus();
            printWindow.print();
            printWindow.close();
          }, 500);
        };
        if (imgs.length > 0) {
          let loaded = 0;
          const onDone = () => {
            loaded++;
            if (loaded >= imgs.length) waitAndPrint();
          };
          imgs.forEach((img: any) => {
            if (img.complete) onDone();
            else { img.onload = onDone; img.onerror = onDone; }
          });
        } else {
          waitAndPrint();
        }
      }
    } else {
      await Print.printAsync({ html });
    }
  };

  const handleScan = () => {
    Alert.alert('Scanner Integration', 'Scanner integration coming soon. Please upload the file instead.');
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera permission is required to capture laboratory results.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled) {
        const photo = result.assets[0];
        const fileObj = {
          uri: photo.uri,
          name: `lab_result_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          size: photo.fileSize || 0
        };
        
        setRecordData(prev => ({
          ...prev,
          attachments: [...prev.attachments, fileObj]
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to capture photo');
    }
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
          <View style={[styles.modalHeader, { 
            paddingTop: Platform.OS === 'ios' ? 12 : (StatusBar.currentHeight || 24) + 12,
            minHeight: Platform.OS === 'ios' ? 64 : (StatusBar.currentHeight || 24) + 64,
            height: 'auto'
          }]}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={onClose} style={styles.headerIconBtn}>
                <MaterialIcons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle} numberOfLines={1}>Consultation Record</Text>
            </View>
            
            <View style={styles.headerRight}>
              <TouchableOpacity 
                activeOpacity={0.7}
                onPress={handleSubmit} 
                style={[
                  styles.modalSaveBtn, 
                  (!recordData.chief_complaint.trim() || submitting || !!dateConflict) && styles.saveBtnDisabled
                ]}
                disabled={submitting || !recordData.chief_complaint.trim() || !!dateConflict}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Real-time Conflict Alert (Modern UI) */}
          {dateConflict && (
            <View style={{
              backgroundColor: '#fee2e2',
              paddingHorizontal: 20,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#fecaca',
            }}>
              <MaterialIcons name="warning" size={20} color="#b91c1c" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#991b1b' }}>APPOINTMENT CONFLICT</Text>
                <Text style={{ fontSize: 13, color: '#b91c1c', marginTop: 1 }}>
                  Already has a {dateConflict.type === 'HISTORY' ? 'visit record' : 'scheduled booking'} on {dayjs(dateConflict.date).format('MMM DD, YYYY')}.
                </Text>
              </View>
            </View>
          )}

          {/* Persistent Historical Records Toggle Bar (Native-Optimized for Small Screens) */}
          {recordHistory && recordHistory.length > 0 && (
            <View 
              key="history-header-persistent-v4" 
              style={{ 
                backgroundColor: '#f8fafc',
                zIndex: 50, // Lowered to avoid blocking Header
                elevation: 5,
                borderBottomWidth: 1,
                borderBottomColor: '#e2e8f0',
                paddingVertical: 4,
              }}
              pointerEvents="auto"
            >
              <TouchableOpacity 
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 20,
                  paddingVertical: 14,
                  backgroundColor: showHistory ? '#eff6ff' : '#ffffff',
                }}
                onPress={() => {
                  const newState = !showHistory;
                  setShowHistory(newState);
                  if (!newState) {
                    // Small delay ensures the history collapses first so the scroll lands exactly 
                    // on the "Resuming Session" banner and Visit Date/Time.
                    setTimeout(() => {
                      // Disabling animation makes it jump instantly to the "Resuming" banner
                      scrollRef.current?.scrollTo({ y: 0, animated: false });
                    }, 100);
                  }
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <MaterialIcons name="history" size={22} color="#3b82f6" />
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e293b' }}>
                    Previous Records ({recordHistory.length})
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 14, color: '#3b82f6', fontWeight: '700' }}>
                    {showHistory ? 'HIDE' : 'VIEW'}
                  </Text>
                  <MaterialIcons 
                    name={showHistory ? "expand-less" : "expand-more"} 
                    size={26} 
                    color="#3b82f6" 
                  />
                </View>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView 
            ref={scrollRef}
            style={styles.content} 
            keyboardShouldPersistTaps="handled"
          >

            {/* Historical Records Content (Redesigned to be IDENTICAL to Active Form) */}
            {recordHistory && recordHistory.length > 0 && showHistory && (
              <View style={{ backgroundColor: '#f1f5f9', paddingBottom: 24 }}>
                {recordHistory.map((rec, index) => (
                  <View key={rec.record_id} style={{ marginBottom: 48 }}>
                    {/* 1. Quick Info Section (History) */}
                    <View style={styles.section}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <MaterialIcons name="event-available" size={20} color="#3b82f6" />
                          <Text style={{ fontSize: 16, fontWeight: '900', color: '#1e293b' }}>
                            {dayjs(rec.visit_date).format('MMMM DD, YYYY')}
                          </Text>
                        </View>
                        {index === 0 && (
                          <View style={styles.lastVisitBadge}>
                            <Text style={styles.lastVisitText}>LAST VISIT</Text>
                          </View>
                        )}
                      </View>
                      
                      <View style={styles.grid}>
                        <View style={styles.gridItem}>
                          <Text style={styles.label}>Visit Time</Text>
                          <TextInput 
                            style={[styles.input, { backgroundColor: '#f8fafc' }]} 
                            value={rec.visit_time ? dayjs('2000-01-01T' + rec.visit_time).format('hh:mm A') : 'N/A'} 
                            editable={false} 
                          />
                        </View>
                        <View style={styles.gridItem}>
                          <Text style={styles.label}>Doctor</Text>
                          <TextInput 
                            style={[styles.input, { backgroundColor: '#f8fafc' }]} 
                            value={rec.doctor_last_name ? `Dr. ${rec.doctor_last_name}` : 'N/A'} 
                            editable={false} 
                          />
                        </View>
                      </View>

                      <View style={[styles.inputGroup, { marginTop: 16 }]}>
                        <Text style={styles.label}>Chief Complaint</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: '#f8fafc' }]}
                          value={rec.chief_complaint || 'N/A'}
                          editable={false}
                          multiline
                        />
                      </View>
                    </View>

                    {/* 2. Vitals Section (Identical to Active Form) */}
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Vitals & Measurements</Text>
                      {(() => {
                        const h_weight = parseFloat(rec.vitals?.weight_kg?.toString() || '0');
                        const h_height = parseFloat(rec.vitals?.height_cm?.toString() || '0');
                        const h_bmi = (h_weight && h_height) ? (h_weight / Math.pow(h_height / 100, 2)).toFixed(1) : '--';
                        const h_bmi_val = parseFloat(h_bmi as string);
                        let hb_text = 'Unknown';
                        let hb_color = '#f1f5f9';
                        if (h_bmi !== '--') {
                          if (h_bmi_val < 18.5) { hb_text = 'Underweight'; hb_color = '#fef3c7'; }
                          else if (h_bmi_val < 25) { hb_text = 'Normal'; hb_color = '#d1fae5'; }
                          else if (h_bmi_val < 30) { hb_text = 'Overweight'; hb_color = '#ffedd5'; }
                          else { hb_text = 'Obese'; hb_color = '#fee2e2'; }
                        }
                        return (
                          <>
                            <View style={styles.grid}>
                              <View style={styles.responsiveGridItemSm}>
                                <Text style={styles.gridLabel}>Weight (kg)</Text>
                                <TextInput style={styles.gridInputSm} value={rec.vitals?.weight_kg?.toString() || '--'} editable={false} />
                              </View>
                              <View style={styles.responsiveGridItemSm}>
                                <Text style={styles.gridLabel}>Height (cm)</Text>
                                <TextInput style={styles.gridInputSm} value={rec.vitals?.height_cm?.toString() || '--'} editable={false} />
                              </View>
                              <View style={styles.responsiveGridItemSm}>
                                <Text style={styles.gridLabel}>BMI</Text>
                                <View style={[styles.bmiBadgeSm, { backgroundColor: hb_color }]}>
                                  <Text style={styles.bmiValueSm}>{h_bmi}</Text>
                                  {h_bmi !== '--' && <Text style={styles.bmiTextSm} numberOfLines={1}>{hb_text}</Text>}
                                </View>
                              </View>
                            </View>

                            <View style={[styles.grid, { gap: 4 }]}>
                              <View style={{ width: 110, marginBottom: 8 }}>
                                <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>BP (mmHg)</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                  <TextInput 
                                    style={[styles.gridInputSm, { width: 45, paddingHorizontal: 4 }]} 
                                    value={rec.vitals?.systolic_bp?.toString() || '--'} 
                                    editable={false} 
                                  />
                                  <Text style={{ color: '#94a3b8', fontWeight: '900', fontSize: 10 }}>/</Text>
                                  <TextInput 
                                    style={[styles.gridInputSm, { width: 45, paddingHorizontal: 4 }]} 
                                    value={(rec.vitals?.diastolic_bp || rec.vitals?.diacholic_bp)?.toString() || '--'} 
                                    editable={false} 
                                  />
                                </View>
                              </View>
                              <View style={{ width: 62, marginBottom: 8 }}>
                                <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>HR (bpm)</Text>
                                <TextInput style={[styles.gridInputSm, { paddingHorizontal: 4 }]} value={rec.vitals?.heart_rate_bpm?.toString() || '--'} editable={false} />
                              </View>
                              <View style={{ width: 62, marginBottom: 8 }}>
                                <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>RR (b/min)</Text>
                                <TextInput style={[styles.gridInputSm, { paddingHorizontal: 4 }]} value={rec.vitals?.respiratory_rate_bpm?.toString() || '--'} editable={false} />
                              </View>
                            </View>

                            <View style={styles.grid}>
                              <View style={styles.responsiveGridItemEqual}>
                                <Text style={styles.gridLabel}>Temp (°C)</Text>
                                <TextInput style={styles.gridInputSm} value={rec.vitals?.temperature_c?.toString() || '--'} editable={false} />
                              </View>
                              <View style={styles.responsiveGridItemEqual}>
                                <Text style={styles.gridLabel}>SpO2 (%)</Text>
                                <TextInput style={styles.gridInputSm} value={rec.vitals?.oxygen_saturation_pct?.toString() || '--'} editable={false} />
                              </View>
                              <View style={styles.responsiveGridItemEqual} />
                            </View>
                          </>
                        );
                      })()}
                    </View>

                    {/* 3. SOAP Section (Identical Grouping) */}
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Clinical (SOAP)</Text>
                      <View style={styles.soapGroup}>
                        <Text style={styles.soapLabel}>S: Subjective</Text>
                        <TextInput style={[styles.input, styles.textAreaSm]} value={rec.subjective || 'None recorded.'} editable={false} multiline />
                      </View>
                      <View style={styles.soapGroup}>
                        <Text style={styles.soapLabel}>O: Objective</Text>
                        <TextInput style={[styles.input, styles.textAreaSm]} value={rec.objective || 'None recorded.'} editable={false} multiline />
                      </View>
                      <View style={styles.nestedSection}>
                        <Text style={styles.sectionTitle}>A: Assessment</Text>
                        {rec.diagnosis_icd_codes?.map((icd: any, idx: number) => (
                          <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, padding: 8, backgroundColor: '#eef2ff', borderRadius: 8 }}>
                             <MaterialIcons name="local-hospital" size={16} color="#3b82f6" style={{ marginRight: 8 }} />
                             <Text style={{ fontWeight: '600', color: '#1e293b' }}>[{icd.code}] {icd.description}</Text>
                          </View>
                        ))}
                        <View style={[styles.soapGroup, { marginBottom: 0, marginTop: rec.diagnosis_icd_codes?.length ? 12 : 0 }]}>
                          <Text style={styles.label}>Assessment Notes</Text>
                          <TextInput style={[styles.input, styles.textAreaSm]} value={rec.assessment || 'None recorded.'} editable={false} multiline />
                        </View>
                      </View>
                    </View>

                    {/* 4. Plan Section (Identical Print Row Logic) */}
                    <View style={styles.section}>
                      <View style={[styles.row, { marginBottom: 16 }]}>
                        <Text style={styles.rxSymbol}>℞</Text>
                        <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Plan & Management</Text>
                      </View>
                      
                      <View style={styles.inputGroup}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                          <Text style={[styles.planLabel, { marginBottom: 0 }]}>DIAGNOSTICS</Text>
                          <TouchableOpacity 
                            style={[styles.previewBtn, { height: 30, paddingHorizontal: 12 }]} 
                            onPress={() => handlePrintPrescription('LABS', rec)}
                          >
                            <MaterialIcons name="science" size={14} color="#3b82f6" />
                            <Text style={{ fontSize: 13, color: '#3b82f6', fontWeight: '800' }}>Labs</Text>
                          </TouchableOpacity>
                        </View>
                        <TextInput style={[styles.input, styles.textAreaSm]} value={rec.plan_diagnostics || 'None recorded.'} editable={false} multiline />
                      </View>

                      <View style={styles.inputGroup}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                          <Text style={[styles.planLabel, { marginBottom: 0 }]}>MEDICATION</Text>
                          <TouchableOpacity 
                            style={[styles.previewBtn, { height: 30, paddingHorizontal: 12 }]} 
                            onPress={() => handlePrintPrescription('RX', rec)}
                          >
                            <MaterialIcons name="medication" size={14} color="#3b82f6" />
                            <Text style={{ fontSize: 13, color: '#3b82f6', fontWeight: '800' }}>Rx</Text>
                          </TouchableOpacity>
                        </View>
                        <TextInput style={[styles.input, styles.textAreaSm]} value={rec.plan_medications || 'None recorded.'} editable={false} multiline />
                      </View>

                      <View style={styles.inputGroup}>
                        <Text style={styles.planLabel}>SPECIAL INSTRUCTIONS</Text>
                        <TextInput style={[styles.input, styles.textAreaSm]} value={rec.plan_instructions || 'None recorded.'} editable={false} multiline />
                      </View>

                      {/* Laboratory Results (Attachments) - Robust Check */}
                      <View style={[styles.inputGroup, { marginTop: 16 }]}>
                        <Text style={styles.planLabel}>LABORATORY RESULTS</Text>
                        {(() => {
                          const historyAttachments = rec.attachmentUrls || rec.attachment_urls || rec.attachments || rec.medical_record_attachments || [];
                          if (historyAttachments.length === 0) {
                            return <Text style={[styles.historyCardValue, { color: '#94a3b8', fontStyle: 'italic', marginTop: 4 }]}>None recorded.</Text>;
                          }
                          
                          return (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
                              {historyAttachments.map((item: any, idx: number) => {
                                // item could be a string URL or an object with url property
                                const url = typeof item === 'string' ? item : (item.url || item.attachment_url);
                                if (!url) return null;
                                
                                const fileName = url.split('/').pop() || `Result ${idx + 1}`;
                                const isImage = /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
                                
                                return (
                                  <TouchableOpacity 
                                    key={idx} 
                                    style={styles.attachmentChip}
                                    onPress={() => Linking.openURL(url.startsWith('http') ? url : `${API_URL}${url}`)}
                                  >
                                    <View style={{ width: 24, height: 24, borderRadius: 4, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                      {isImage ? (
                                        <Image 
                                          source={{ uri: url.startsWith('http') ? url : `${API_URL}${url}` }} 
                                          style={{ width: '100%', height: '100%', resizeMode: 'cover' }} 
                                        />
                                      ) : (
                                        <MaterialIcons name="description" size={14} color="#64748b" />
                                      )}
                                    </View>
                                    <Text style={styles.attachmentBadgeText} numberOfLines={1}>{fileName}</Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          );
                        })()}
                      </View>

                      {/* Next Follow-Up Date */}
                      {rec.follow_up_date && (
                        <View style={[styles.dateBanner, { marginTop: 24, marginHorizontal: 0, shadowOpacity: 0 }]}>
                          <MaterialIcons name="event-available" size={18} color="#3b82f6" />
                          <Text style={styles.dateBannerText}>
                            Next Follow-up: <Text style={{ fontWeight: '900' }}>{dayjs(rec.follow_up_date).format('MMMM DD, YYYY')}</Text>
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Quick Info */}
            <View style={styles.section}>
               {editingRecordId && (
                 <View style={styles.editingBanner}>
                   <MaterialIcons name="edit" size={16} color="#059669" />
                   <Text style={styles.editingBannerText}>Resuming session from today</Text>
                 </View>
               )}
               <View style={styles.grid}>
                 <View style={styles.gridItem}>
                    <Text style={styles.label}>Visit Date</Text>
                    <TextInput
                      style={styles.input}
                      value={recordData.visit_date}
                      onChangeText={txt => setRecordData({ ...recordData, visit_date: txt })}
                      placeholder="YYYY-MM-DD"
                    />
                 </View>
                 <View style={styles.gridItem}>
                    <Text style={styles.label}>Visit Time</Text>
                    <TextInput
                      style={styles.input}
                      value={recordData.visit_time || ''}
                      onChangeText={txt => setRecordData({ ...recordData, visit_time: txt })}
                      placeholder="HH:MM AM/PM"
                    />
                 </View>
               </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Chief Complaint *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={recordData.chief_complaint}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, chief_complaint: txt }))}
                  placeholder="What is the main reason for visit?"
                  multiline
                />
              </View>
            </View>

            {/* Vitals Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Vitals & Measurements</Text>
              <View style={styles.grid}>
                <View style={styles.responsiveGridItemSm}>
                  <Text style={styles.gridLabel}>Weight (kg)</Text>
                  <TextInput
                    style={styles.gridInputSm}
                    keyboardType="numeric"
                    value={recordData.vitals.weight_kg}
                    onChangeText={val => updateVitals('weight_kg', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.responsiveGridItemSm}>
                  <Text style={styles.gridLabel}>Height (cm)</Text>
                  <TextInput
                    style={styles.gridInputSm}
                    keyboardType="numeric"
                    value={recordData.vitals.height_cm}
                    onChangeText={val => updateVitals('height_cm', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.responsiveGridItemSm}>
                  <Text style={styles.gridLabel}>BMI</Text>
                  <View style={[styles.bmiBadgeSm, { backgroundColor: bmiInterpretation?.color || '#f1f5f9' }]}>
                    <Text style={styles.bmiValueSm}>{bmi || '--'}</Text>
                    {bmiInterpretation && <Text style={styles.bmiTextSm} numberOfLines={1}>{bmiInterpretation.text}</Text>}
                  </View>
                </View>
              </View>



              <View style={[styles.grid, { gap: 4 }]}>
                {/* Row 2: BP, HR, RR - PRECISION SQUEEZE for Android */}
                <View style={{ width: 110, marginBottom: 8 }}>
                  <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>BP (mmHg)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <TextInput
                      style={[styles.gridInputSm, { width: 45, paddingHorizontal: 4 }]}
                      keyboardType="numeric"
                      placeholder="Sys"
                      value={recordData.vitals.systolic_bp}
                      onChangeText={val => updateVitals('systolic_bp', val)}
                      editable={user?.role !== 'DOCTOR'}
                    />
                    <Text style={{ color: '#94a3b8', fontWeight: '900', fontSize: 10 }}>/</Text>
                    <TextInput
                      style={[styles.gridInputSm, { width: 45, paddingHorizontal: 4 }]}
                      keyboardType="numeric"
                      placeholder="Dia"
                      value={recordData.vitals.diastolic_bp}
                      onChangeText={val => updateVitals('diastolic_bp', val)}
                      editable={user?.role !== 'DOCTOR'}
                    />
                  </View>
                </View>
                <View style={{ width: 62, marginBottom: 8 }}>
                  <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>HR (bpm)</Text>
                  <TextInput
                    style={[styles.gridInputSm, { paddingHorizontal: 4 }]}
                    keyboardType="numeric"
                    value={recordData.vitals.heart_rate_bpm}
                    onChangeText={val => updateVitals('heart_rate_bpm', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={{ width: 62, marginBottom: 8 }}>
                  <Text style={[styles.gridLabel, { fontSize: 10.5 }]}>RR (b/min)</Text>
                  <TextInput
                    style={[styles.gridInputSm, { paddingHorizontal: 4 }]}
                    keyboardType="numeric"
                    value={recordData.vitals.respiratory_rate_bpm}
                    onChangeText={val => updateVitals('respiratory_rate_bpm', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
              </View>

              <View style={styles.grid}>
                {/* Row 3: Temp, SpO2 */}
                <View style={styles.responsiveGridItemEqual}>
                  <Text style={styles.gridLabel}>Temp (°C)</Text>
                  <TextInput
                    style={styles.gridInputSm}
                    keyboardType="numeric"
                    value={recordData.vitals.temperature_c}
                    onChangeText={val => updateVitals('temperature_c', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.responsiveGridItemEqual}>
                  <Text style={styles.gridLabel}>SpO2 (%)</Text>
                  <TextInput
                    style={styles.gridInputSm}
                    keyboardType="numeric"
                    value={recordData.vitals.oxygen_saturation_pct}
                    onChangeText={val => updateVitals('oxygen_saturation_pct', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.responsiveGridItemEqual} />
              </View>

              <TouchableOpacity 
                style={[styles.optionalToggle, user?.role === 'DOCTOR' && { opacity: 0.5 }]}
                onPress={() => user?.role !== 'DOCTOR' && setShowOptionalVitals(!showOptionalVitals)}
                disabled={user?.role === 'DOCTOR'}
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
                      editable={user?.role !== 'DOCTOR'}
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
                      editable={user?.role !== 'DOCTOR'}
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
                  onChangeText={txt => setRecordData(prev => ({ ...prev, subjective: txt }))}
                />
              </View>

              <View style={styles.soapGroup}>
                <Text style={styles.soapLabel}>O: Objective</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Physical findings, observations..."
                  value={recordData.objective}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, objective: txt }))}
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
                    onChangeText={txt => setRecordData(prev => ({ ...prev, assessment: txt }))}
                  />
                </View>
              </View>
            </View>

            {/* Plan Section */}
            <View style={styles.section}>
              {/* Plan Section Header (Clean Title Only) */}
              <View style={[styles.row, { marginBottom: 12 }]}>
                <Text style={styles.rxSymbol}>℞</Text>
                <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Plan & Management</Text>
              </View>
              
              <View style={styles.inputGroup}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={[styles.planLabel, { marginBottom: 0 }]}>DIAGNOSTICS</Text>
                  <TouchableOpacity 
                    style={[styles.previewBtn, { paddingVertical: 2, height: 28, paddingHorizontal: 10 }]} 
                    onPress={() => { setPrescriptionMode('LABS'); setIsPrescriptionModalOpen(true); }}
                  >
                    <MaterialIcons name="science" size={14} color="#3b82f6" />
                    <Text style={{ fontSize: 12, color: '#3b82f6', fontWeight: '700' }}>Labs</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Requested tests (CBC, X-Ray, etc.)"
                  value={recordData.plan_diagnostics}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, plan_diagnostics: txt }))}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={[styles.planLabel, { marginBottom: 0 }]}>MEDICATION</Text>
                  <TouchableOpacity 
                    style={[styles.previewBtn, { paddingVertical: 2, height: 28, paddingHorizontal: 10 }]} 
                    onPress={() => { setPrescriptionMode('RX'); setIsPrescriptionModalOpen(true); }}
                  >
                    <MaterialIcons name="medication" size={14} color="#3b82f6" />
                    <Text style={{ fontSize: 12, color: '#3b82f6', fontWeight: '700' }}>Rx</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Prescribed drugs, dosage, frequency"
                  value={recordData.plan_medications}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, plan_medications: txt }))}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Special Instructions</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Follow-up instructions, diet, exercise..."
                  value={recordData.plan_instructions}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, plan_instructions: txt }))}
                />
              </View>
            </View>

            {/* Laboratory Results Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Laboratory Results</Text>
              
              <View style={styles.labControls}>
                <TouchableOpacity style={styles.labBtnSm} onPress={handleScan}>
                  <MaterialIcons name="document-scanner" size={18} color="#64748b" />
                  <Text style={styles.labBtnTextSm}>Scan Result</Text>
                </TouchableOpacity>

                <View style={styles.row}>
                  <TouchableOpacity style={[styles.labBtnSm, { flex: 1, marginRight: 8 }]} onPress={takePhoto}>
                    <MaterialIcons name="camera-alt" size={18} color="#3b82f6" />
                    <Text style={styles.labBtnTextSm}>Capture</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.labBtnSm, { flex: 1 }]} onPress={pickFiles}>
                    <MaterialIcons name="upload-file" size={18} color="#3b82f6" />
                    <Text style={styles.labBtnTextSm}>Upload</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {recordData.attachments.length > 0 && (
                <View style={[styles.resultsPreviewContainer, { marginTop: 16 }]}>
                  <Text style={styles.uploadedTitle}>Uploaded Results:</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewsScroll}>
                    {recordData.attachments.map((file, idx) => (
                      <View key={idx} style={styles.previewItem}>
                        <TouchableOpacity 
                          style={styles.previewThumbnail}
                          onPress={() => file.mimeType?.includes('image') ? setSelectedPreviewUri(file.uri) : null}
                          activeOpacity={0.8}
                        >
                          {file.mimeType?.includes('image') ? (
                            <Image source={{ uri: file.uri }} style={styles.thumbnailImg} />
                          ) : (
                            <View style={styles.fileIconPlaceholder}>
                              <MaterialIcons name="description" size={32} color="#94a3b8" />
                              <Text style={styles.fileExtension}>PDF</Text>
                            </View>
                          )}
                          <TouchableOpacity 
                            style={styles.removePreviewBtn} 
                            onPress={() => removeAttachment(idx)}
                          >
                            <MaterialIcons name="cancel" size={18} color="#ef4444" />
                          </TouchableOpacity>
                        </TouchableOpacity>
                        <Text style={styles.previewLabel} numberOfLines={1}>{file.name}</Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}
              <View style={[styles.inputGroup, { marginTop: 24 }]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.label}>Scheduled Follow-up</Text>
                  {recordData.follow_up_date ? (
                    <TouchableOpacity 
                      onPress={() => setRecordData({ ...recordData, follow_up_date: '' })}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    >
                      <MaterialIcons name="close" size={16} color="#ef4444" />
                      <Text style={{ color: '#ef4444', fontWeight: '700', fontSize: 13 }}>Clear</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View style={styles.calendarContainer}>
                   <Calendar
                     minDate={dayjs().format('YYYY-MM-DD')}
                     current={recordData.follow_up_date || new Date().toISOString()}
                     onDayPress={(day) => {
                       setRecordData({ ...recordData, follow_up_date: day.dateString });
                     }}
                     markedDates={{
                       [recordData.follow_up_date || '']: { 
                         selected: true, 
                         disableTouchEvent: true, 
                         selectedColor: '#3b82f6' 
                       }
                     }}
                     theme={{
                       backgroundColor: '#ffffff',
                       calendarBackground: '#ffffff',
                       textSectionTitleColor: '#64748b',
                       selectedDayBackgroundColor: '#3b82f6',
                       selectedDayTextColor: '#ffffff',
                       todayTextColor: '#3b82f6',
                       dayTextColor: '#0f172a',
                       textDisabledColor: '#cbd5e1',
                       arrowColor: '#3b82f6',
                       monthTextColor: '#0f172a',
                       textDayFontWeight: '600',
                       textMonthFontWeight: '800',
                       textDayHeaderFontWeight: '700',
                       textDayFontSize: 13,
                       textMonthFontSize: 15,
                       textDayHeaderFontSize: 11,
                     }}
                   />
                </View>
                
                {recordData.follow_up_date && (
                  <View style={styles.dateBanner}>
                     <MaterialIcons name="event-available" size={18} color="#3b82f6" />
                     <Text style={styles.dateBannerText}>
                        Confirmed for <Text style={{ fontWeight: '900' }}>{dayjs(recordData.follow_up_date).format('MMMM DD, YYYY')}</Text>
                     </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Separator to keep bottom padding */}

            <View style={{ height: 100 }} />
          </ScrollView>
        </View>

        {/* Prescription Preview Modal */}
        <Modal 
          visible={isPrescriptionModalOpen} 
          animationType="fade" 
          transparent
          onRequestClose={() => setIsPrescriptionModalOpen(false)}
        >
          <View style={styles.previewOverlay}>
            <View style={styles.previewContainer}>
              <View style={styles.previewHeader}>
                 <Text style={styles.previewHeaderTitle}>
                    {prescriptionMode === 'LABS' ? 'Labs Preview (A5)' : 'Medication Preview (A5)'}
                 </Text>
                 <TouchableOpacity style={styles.previewCloseBtn} onPress={() => setIsPrescriptionModalOpen(false)}>
                    <MaterialIcons name="close" size={20} color="#64748b" />
                 </TouchableOpacity>
              </View>

               {/* Font Size Control */}
               <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#f8fafc', borderBottomWidth: 1, borderColor: '#e2e8f0' }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginRight: 12 }}>Print Text Size:</Text>
                  <TouchableOpacity 
                    onPress={() => setPrintFontSize(s => Math.max(8, s - 1))} 
                    style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="remove" size={18} color="#475569" />
                  </TouchableOpacity>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginHorizontal: 12, minWidth: 40, textAlign: 'center' }}>{printFontSize}px</Text>
                  <TouchableOpacity 
                    onPress={() => setPrintFontSize(s => Math.min(24, s + 1))} 
                    style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="add" size={18} color="#475569" />
                  </TouchableOpacity>
               </View>
              
              <ScrollView 
                style={{ flex: 1, backgroundColor: '#f1f5f9' }} 
                contentContainerStyle={{ padding: 12 }}
              >
                 <View style={styles.prescriptionPad}>
                    <View style={[styles.padHeader, { position: 'relative', height: 60, justifyContent: 'center', alignItems: 'center' }]}>
                        <View style={{ position: 'absolute', left: 0 }}>
                           <Image 
                             source={clinicLogoPng} 
                             style={{ width: 48, height: 48, resizeMode: 'contain' }} 
                           />
                        </View>
                        <View style={{ alignItems: 'center' }}>
                           <Text style={[styles.padDoctorName, { textAlign: 'center' }]}>{doctorFullName}</Text>
                           <Text style={[styles.padQualification, { textAlign: 'center' }]}>{doctorSpecialization}</Text>
                        </View>
                        <View style={styles.padDivider} />
                    </View>

                    <View style={styles.padGrid}>
                       <View style={styles.padRow}>
                          <View style={{ width: '58%', flexDirection: 'row', alignItems: 'flex-end', paddingRight: 10 }}>
                             <Text style={[styles.padText, { fontWeight: '700', paddingBottom: 2, width: 65 }]}>Name:</Text>
                             <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#000' }}>
                                 <Text style={[styles.padText, { paddingBottom: 1 }]} numberOfLines={1}>{patient?.firstName || ''} {patient?.lastName || ''}</Text>
                             </View>
                          </View>
                          <View style={{ width: '23%', flexDirection: 'row', alignItems: 'flex-end', paddingRight: 10 }}>
                             <Text style={[styles.padText, { fontWeight: '700', paddingBottom: 2 }]}>Age: </Text>
                             <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#000' }}>
                                <Text style={[styles.padText, { paddingBottom: 1 }]} numberOfLines={1}>{calculateAge(patient?.dateOfBirth)}</Text>
                             </View>
                          </View>
                          <View style={{ width: '19%', flexDirection: 'row', alignItems: 'flex-end' }}>
                             <Text style={[styles.padText, { fontWeight: '700', paddingBottom: 2 }]}>Sex: </Text>
                             <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#000' }}>
                                 <Text style={[styles.padText, { paddingBottom: 1 }]} numberOfLines={1}>{patient?.gender ? (patient.gender.toLowerCase().startsWith('f') ? 'Female' : 'Male') : ''}</Text>
                             </View>
                          </View>
                       </View>
                       <View style={[styles.padRow, { marginTop: 12 }]}>
                          <View style={{ width: '58%', flexDirection: 'row', alignItems: 'flex-end', paddingRight: 10 }}>
                             <Text style={[styles.padText, { fontWeight: '700', paddingBottom: 2, width: 65 }]}>Address:</Text>
                             <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#000' }}>
                                <Text style={[styles.padText, { paddingBottom: 1 }]} numberOfLines={1}>{patient?.address || ''}</Text>
                             </View>
                          </View>
                          <View style={{ width: '42%', flexDirection: 'row', alignItems: 'flex-end' }}>
                             <Text style={[styles.padText, { fontWeight: '700', paddingBottom: 2 }]}>Date: </Text>
                             <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#000' }}>
                                <Text style={[styles.padText, { paddingBottom: 1 }]} numberOfLines={1}>{dayjs().format('MMM DD, YYYY')}</Text>
                             </View>
                          </View>
                       </View>
                    </View>

                    <View style={styles.padContent}>
                       <Text style={styles.padRx}>℞</Text>
                       <View style={{ marginLeft: 35, marginTop: 10 }}>
                          {prescriptionMode === 'LABS' && recordData.plan_diagnostics ? (
                            <View style={{ marginBottom: 12 }}>
                               <Text style={[styles.padLabel, { fontSize: printFontSize }]}>DIAGNOSTICS:</Text>
                               <Text style={[styles.padBody, { fontSize: printFontSize }]}>{recordData.plan_diagnostics}</Text>
                            </View>
                          ) : null}
                          {prescriptionMode === 'RX' && recordData.plan_medications ? (
                             <View style={{ marginBottom: 12 }}>
                                <Text style={[styles.padLabel, { fontSize: printFontSize }]}>MEDICATION:</Text>
                                <Text style={[styles.padBody, { fontSize: printFontSize }]}>{recordData.plan_medications}</Text>
                             </View>
                           ) : null}
                           {prescriptionMode === 'RX' && recordData.plan_instructions ? (
                             <View>
                                <Text style={[styles.padLabel, { fontSize: printFontSize }]}>SPECIAL INSTRUCTIONS:</Text>
                                <Text style={[styles.padBody, { fontSize: printFontSize }]}>{recordData.plan_instructions}</Text>
                             </View>
                           ) : null}
                       </View>
                    </View>

                    <View style={styles.padFooter}>
                        <TouchableOpacity 
                           style={{ alignSelf: 'flex-start', minWidth: 220 }}
                           onPress={() => setShowDatePicker(true)}
                        >
                           <Text style={[styles.padText, { fontSize: 11, fontWeight: '700' }]}>Next Follow Up: </Text>
                           <View style={{ borderBottomWidth: 1, borderColor: '#000', marginTop: 20, paddingBottom: 2 }}>
                              <Text style={[styles.padText, { paddingBottom: 1, fontSize: 11 }]} numberOfLines={1}>
                                 {recordData.follow_up_date ? dayjs(recordData.follow_up_date).format('MMM DD, YYYY') : ' (Click to set) '}
                              </Text>
                           </View>
                        </TouchableOpacity>
                       <View style={{ alignItems: 'flex-end', alignSelf: 'flex-end', marginTop: 80 }}>
                          <View style={{ paddingTop: 6, alignItems: 'flex-start' }}>
                             <Text 
                               numberOfLines={1} 
                               adjustsFontSizeToFit 
                               style={[styles.padDoctorName, { fontSize: 11, textTransform: 'uppercase' }]}
                             >
                                {doctorFullName}
                             </Text>
                             <Text style={[styles.padFooterInfo, { fontSize: 10, marginTop: 2, fontWeight: '700' }]}>Licence No. {doctorLicense}</Text>
                             <Text style={[styles.padFooterInfo, { fontSize: 10, marginTop: 1, fontWeight: '700' }]}>PTR No. {doctorPtr}</Text>
                          </View>
                       </View>
                    </View>
                 </View>
              </ScrollView>

              <View style={styles.previewFooterAction}>
                 <TouchableOpacity 
                   style={styles.printActionBtn} 
                   onPress={() => handlePrintPrescription()}
                 >
                    <MaterialIcons name="print" size={20} color="#fff" />
                    <Text style={styles.printActionBtnText}>
                       Print {prescriptionMode === 'LABS' ? 'Labs' : 'Medications'} (A5)
                    </Text>
                 </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Shared Follow-up Date Picker Modal */}
        <Modal 
          visible={showDatePicker} 
          transparent 
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 20, width: '100%', maxWidth: 400, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.25, shadowRadius: 15, elevation: 10 }}>
              <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff' }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>Set Follow-up Date</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)} style={{ padding: 4 }}>
                  <MaterialIcons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
              <View style={{ padding: 16 }}>
                <Calendar
                  minDate={dayjs().format('YYYY-MM-DD')}
                  current={recordData.follow_up_date || new Date().toISOString()}
                  onDayPress={(day) => {
                    setRecordData({ ...recordData, follow_up_date: day.dateString });
                    setShowDatePicker(false);
                  }}
                  markedDates={{
                    [recordData.follow_up_date || '']: { 
                      selected: true, 
                      disableTouchEvent: true, 
                      selectedColor: '#3b82f6' 
                    }
                  }}
                  theme={{
                    selectedDayBackgroundColor: '#3b82f6',
                    todayTextColor: '#3b82f6',
                    arrowColor: '#3b82f6',
                    textMonthFontWeight: '700',
                    textDayHeaderFontWeight: '600',
                  }}
                />
                
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                  <TouchableOpacity 
                    style={{ flex: 1, padding: 14, backgroundColor: '#f1f5f9', borderRadius: 12, alignItems: 'center' }}
                    onPress={() => setShowDatePicker(false)}
                  >
                    <Text style={{ color: '#475569', fontWeight: '600' }}>Cancel</Text>
                  </TouchableOpacity>
                  
                  {recordData.follow_up_date ? (
                    <TouchableOpacity 
                      style={{ flex: 1, padding: 14, backgroundColor: '#fee2e2', borderRadius: 12, alignItems: 'center' }}
                      onPress={() => {
                         setRecordData({ ...recordData, follow_up_date: '' });
                         setShowDatePicker(false);
                      }}
                    >
                      <Text style={{ color: '#ef4444', fontWeight: '700' }}>Clear Filter</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </Modal>

        {/* Full-screen Image Preview Viewer */}
        <Modal visible={!!selectedPreviewUri} transparent animationType="fade">
          <View style={styles.viewerOverlay}>
            <TouchableOpacity 
              style={styles.viewerCloseBtn} 
              onPress={() => setSelectedPreviewUri(null)}
            >
              <MaterialIcons name="close" size={30} color="#ffffff" />
            </TouchableOpacity>
            {selectedPreviewUri && (
              <Image 
                source={{ uri: selectedPreviewUri || '' }} 
                style={styles.viewerImg} 
              />
            )}
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    width: '100%',
    zIndex: 999, // Increased to ensure interactive
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 4,
    ...Platform.select({
      ios: { paddingTop: 44 + 8 },
      android: { paddingTop: 16 },
      web: { paddingTop: 16 },
    }),
  },
  headerLeft: {
    width: 60,
    alignItems: 'flex-start',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    width: 80,
    alignItems: 'flex-end',
  },
  headerIconBtn: {
    padding: 8,
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  modalSaveBtn: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  saveBtnDisabled: {
    backgroundColor: '#94a3b8',
    shadowOpacity: 0,
    elevation: 0,
  },
  modalSaveBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 24,
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  nestedSection: {
    padding: 20,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 20,
    letterSpacing: 0.2,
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
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: '500',
    color: '#0f172a',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 16,
  },
  textAreaSm: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  gridItem: {
    flex: 1,
  },
  responsiveGridItem: {
    flex: 1,
    minWidth: '45%', // Forces 2 columns on small screens
    marginBottom: 8,
  },
  responsiveGridItemSm: {
    flex: 1,
    minWidth: 75, 
    marginBottom: 8,
  },
  responsiveGridItemEqual: {
    flex: 1,
    minWidth: 70, 
    marginBottom: 8,
  },
  gridLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  gridInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  gridInputSm: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    height: 36,
  },
  bmiBadge: {
    height: 40,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 6,
  },
  bmiBadgeSm: {
    height: 36,
    borderRadius: 8,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    width: '100%',
  },
  bmiValue: {
    fontWeight: '800',
    color: '#ffffff',
    fontSize: 14,
  },
  bmiValueSm: {
    fontWeight: '900',
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 14,
  },
  bmiText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  bmiTextSm: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 1,
  },
  soapGroup: {
    marginBottom: 20,
  },
  soapLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  rxSymbol: {
    fontSize: 32,
    fontWeight: '600',
    color: '#3b82f6',
    marginRight: 10,
    marginTop: -6,
  },
  planLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
    textTransform: 'uppercase',
    marginBottom: 8,
    letterSpacing: 0.5,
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
  attachmentsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  attachmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    gap: 6,
    maxWidth: '48%',
  },
  attachmentName: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
  },
  attachmentText: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
  },
  labControls: {
    gap: 10,
  },
  labBtnSm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 8,
  },
  labBtnTextSm: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  resultsPreviewContainer: {
    marginVertical: 4,
  },
  previewsScroll: {
    flexDirection: 'row',
  },
  previewItem: {
    width: 100,
    marginRight: 12,
  },
  calendarContainer: {
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  dateBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b82f6',
    gap: 8,
  },
  dateBannerText: {
    color: '#1e40af',
    fontSize: 13,
    fontWeight: '600',
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  presetBtnActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  presetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  presetBtnTextActive: {
    color: '#3b82f6',
  },
  followUpEcho: {
    marginTop: 10,
    fontSize: 12,
    color: '#475569',
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  previewThumbnail: {
    width: 100,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  fileIconPlaceholder: {
    alignItems: 'center',
  },
  fileExtension: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    marginTop: 2,
  },
  removePreviewBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#ffffff',
    borderRadius: 10,
  },
  previewLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
    textAlign: 'center',
  },
  uploadedTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    textTransform: 'uppercase',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  viewerImg: {
    width: '100%',
    height: '80%',
    resizeMode: 'contain',
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  previewBtnText: {
    color: '#3b82f6',
    fontWeight: '700',
    fontSize: 12,
  },
  prescriptionPad: {
    backgroundColor: '#fff',
    width: '100%',
    minHeight: 400,
    padding: 12,
    borderRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    fontFamily: Platform.OS === 'ios' ? 'Times New Roman' : 'serif',
  },
  padHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 8,
  },
  padHeader: {
    marginBottom: 12,
  },
  padDoctorName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#000',
    letterSpacing: 0.5,
  },
  padQualification: {
    fontSize: 9,
    fontStyle: 'italic',
    color: '#000',
    marginTop: 2,
  },
  padDivider: {
    width: '100%',
    height: 2,
    backgroundColor: '#000',
    marginTop: 10,
  },
  padGrid: {
    marginBottom: 12,
  },
  padRow: {
    flexDirection: 'row',
  },
  padText: {
    fontSize: 10,
    color: '#000',
    flexShrink: 1,
  },
  padContent: {
    minHeight: 200,
  },
  padRx: {
    fontSize: 28,
    color: '#000',
    position: 'absolute',
    left: 0,
    top: 0,
  },
  padLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#000',
    marginBottom: 4,
  },
  padBody: {
    fontSize: 11,
    color: '#000',
  },
  padFooter: {
    marginTop: 20,
  },
  padFooterInfo: {
    fontSize: 9,
    color: '#000',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  optionalToggleText: {
    color: '#3b82f6',
    fontWeight: '600',
    fontSize: 13,
  },
  optionalToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  previewContainer: {
    width: '82%',
    maxHeight: '88%',
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 20,
  },
  attachmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    gap: 6,
  },
  attachmentBadgeText: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '700',
    maxWidth: 150,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#fff',
  },
  previewHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  previewCloseBtn: {
    padding: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
  },
  previewFooterAction: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  printActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  printActionBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  historyContainer: {
    margin: 16,
    marginBottom: 0,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  historyHeaderSticky: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
  },
  historyHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  historyContentContainer: {
    marginHorizontal: 16,
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 0,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    zIndex: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  historyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  historyContent: {
    padding: 16,
    gap: 16,
    backgroundColor: '#f8fafc',
  },
  historyCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 12,
  },
  historyCardTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyCardDate: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  historyCardDoctor: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  historyCardBody: {
    gap: 2,
  },
  historyCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  historyCardValue: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  historyActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  historyActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  lastVisitBadge: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  lastVisitText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  editingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  editingBannerText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  bottomCollapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b82f6',
    borderStyle: 'solid',
    gap: 8,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  bottomCollapseText: {
    color: '#3b82f6',
    fontWeight: '700',
    fontSize: 13,
  },
  floatingHistoryToggle: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 9999,
    gap: 6,
  },
  floatingHistoryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

