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
  Image,
  Linking,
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
import { fetchPatientMedicalRecords } from '../../../../services/doctorService';
import { Asset } from 'expo-asset';
import { getBackendUrl } from '../../../../utils/networkConfig';

const API_URL = getBackendUrl();

const clinicLogoBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAjEAAAG9CAYAAADk9SfKAAAQAElEQVR4Aez9B7hd1ZUmiq4cd857n3yOssgSSSZIJggEIkvGgDEYl122y67Y6fZ9r+h73/fd+1737dxd5SrngLGwwSSBSBIogJCE4pGOTg4757RyemNuLBpjMFHoSFr7O+OsNNcM/5xrzn/+Y+61Ccz9uAi4CLgIuAi4CLgIuAichgi4JOY0rDQ3yy4CLgIuAi4CpxIBN+35goBLYuZLTbj5cBFwEXARcBFwEXAR+FgIuCTmY8HlBnYRcBFwETh1CLgpuwi4CPwhAi6J+UM83CMXARcBFwEXARcBF4HTBAGXxJwmFeVm00Xg1CHgpuwi4CLgIjA/EXBJzPysFzdXLgIuAi4CLgIuAi4CH4KAS2I+BCD38qlDwE3ZRcBFwEXARcBF4E8h4JKYP4WOe81FwEXARcBFwEXARWDeIuCSmD+qGveEi4CLgIuAi4CLgIvA6YCAS2JOh1py8+gi4CLgIuAi4CIwnxE4RXlzScwpAt5N1kXARcBFwEXARcBF4NMh4JKYT4efe7eLgIuAi4CLwKlDwE35LEfAJTFneQNwi+8i4CLgIuAi4CJwuiLgkpjTtebcfLsIuAicOgTclF0EXATmBQIuiZkX1eBmwkXARcBFwEXARcBF4OMi4JKYj4uYG95F4NQh4KbsIuAi4CLgIvAuBFwS8y4w3F0XARcBFwEXARcBF4HTBwGXxJw+dXXqcuqm7CLgIuAi4CLgIjAPEXBJzDysFDdLLgIuAi4CLgIuAi4CH44AfCYxH557N4SLgIuAi4CLgIuAi8BZi4BLYs7aqncL7iLgIuAi4CJw5iFwdpXIJTFnV327pXURcBFwEXARcBE4YxBwScwZU5VuQVwEXARcBE4dAm7KLgKnAgGXxJwK1N00XQRcBFwEXARcBFwEPjUCLon51BC6EbgIuAicOgTclF0EXATOZgRcEnM2175bdheB0xABZ9Mm0nEct+86DevOzbKLwGeNgNsRfNaIuvGdFQi4hfxkCCACMja2md2792lheHirB9nBg1tEZHv37hXQ9o03Nvt27Xo+tHfr05HdLz0efvt4F4+2O1/+bd/zrLl86/OPLXzttc3RrVu3Up8sJ+5dLgIuAmcCAi6JORNq0S2Di8AnQADUDPy99gmiwd4VB+E4m8hNoJQgcjE8vIk5QVjeeOnJ+DO/+/mqTWbltrd2T989emz2K/v3Hnrw0J7hrx09OPHA8SPT948f2/PVg/uOPzR88Oi3D+196y/3HD74128NH/vLkYMjfzY1+tZXRo+OPnTk2OjfTE1N/JtMLvf1Vrm0CsPq3UB+6E+Sb/ceFwEXgdMfAZfEnFZ16GbWReDjIYBIBSISSOEYGdnh3b9/a+DY7pfCh994Kb5//4vJ3buf6zr4+jMpZPt3vpg8uHNLbBipIHtf9COVBCkmu3bt4oEodFQSdG7sjTd8KJ7h4edDb721OYri2bfrucE9O59e+tpr7HnRoH2xqeavyMzoq8eOVb9YyDa+OFfMr5+Znf7Lycmpfzs+OfG/z8xM/+uZmZm/m56Z+dvZmdl/MT019a+mJif/9eT4+L8cOz76V6Njx789cuz4N8fGR781cnzkb8eOH//fJsYn/npudu5LhULxi9VK9fpGvXWlJak9llX3ISJ1Ahm0j+zEsbt1EXAROHMRcEnMmVu3bsnOMARgYCaATNBzQCoQmdgLROPQ9meCiHQgYoIM7aNziGSg4zdf43ozM+2LsrP566fHJtcXM5lbp6Vun1///88/v888v/vX01NRz+Vzu6Ww2+/NMNntXNpt9JJvN/ptcLndLoVC4s1gs3m+Y5lXNZrOv1Wp5TNN0vO3i6z+K90v7X43D0K6v7T77Yfvx3vD/vP9U9993302PHz/e6fU6T8Xj8R83Go0XGo3Gi+Pj47daLVv71re+pT1z8mTr88eOdW7ct6/94ksvLfvGN77Bnjh5snPr7betPPXUU83f/OY36re//W39scceu7L1yiutp//7vzffe9VVt8H/B15+pXPl5s2b2zfe9p0rN2/Z8mfbtm9/YtvZOx/ZunXb32zfseNPdu3e/dDOXbt+uH3Hjh/v2Lnzxzu3nzW7a+eZf7f7zLPP3X3WWRfsfujI6xcuXHi+uXhx+aIrFpYvLp886f7859///KFDh6784uHDh6/60le+cumho0ePrly6NP7YpUvj7z906NB79n96X78P/Zp3937v5sO5vEfn8D3nUv/7yU+uPHjggB/+BfD5C1/8YvH7X/zi8rv+D4X65vX6+eU4uW5L+gL5vX4U7vJ9o6D/S6S/r1yX9e9N/b6g67v6B/Zf0h+v/79/L/5Ldfrf1f7Uf/4uC9f8f/r/z6W77rrrv68vXFzZf88998y+9+67X79rZmbzX23ZPPPXW7du/f72HTv+4uzZs9+7eP78T88776vH5uePn9w0O33y4UcfXdY6Ymxd2bp1K88Y84Ax9u+fP368/sKLL768fPHihSseeOCB9vLKKv3pnyo9/2Rk60TjR/XG2D8fPXL8X+HhODo6un70+IidMh7E/1+7Tid7zZ0R4Kxfc+f/C5F/FwX9U51O58uNfvt3enZvnfV2+0rvsh07dlC4D0a29/vdT/db7S937d5nt2/fzlL9f8fX3/00+Xv9Gf8Z/C/3P+I60p7R60eX6Z90/C7/+e//779v1+pX1Wq15/CH/B/K5WJmYf7YmU73vOeff97R/+fErt33ff8vHnrkRye3btv28mP3P9C5as+ejZ8/9MDm02fPnn3qySef+p39Z5y58Zxzztl03nnnbT57796PnbX9rD0fPvusXX947tnb5vbfueX655977p+p6AOf+MQXF/Yffv1zL+zd7/H/AYY3v3WAsSVsAAAAAElFTkSuQmCC";
const clinicLogoPng = require('../../../../../assets/clinic_logo.png');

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
              vitals: {
                ...prev.vitals,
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
          vitals: {
            ...prev.vitals,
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
      // Form always starts empty for clinical fields.
      // We only maintain the doctor_id and default visit info.
      const isEditing = !!initialData?.record_id;
      setEditingRecordId(initialData?.record_id || null);
      
      setRecordData(prev => ({
        ...prev,
        record_id: initialData?.record_id || '', // Maintain the ID for threading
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

  const doctorFullName = user?.first_name ? `DR. ${user.first_name.toUpperCase()} ${user.last_name ? user.last_name.toUpperCase() : ''}`.trim() : 'DR. JONAH CHRISTI MIÑOZA-ANCOG';
  const doctorSpecialization = user?.specialization || 'Diplomate , Family and Community Medicine';

  const [showOptionalVitals, setShowOptionalVitals] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);

  useEffect(() => {
    if (visible && patient?.id) {
      const loadHistory = async () => {
        setLoadingHistory(true);
        try {
          const data = await fetchPatientMedicalRecords(patient.id, 1, 50);
          const records = data.records || [];
          setHistory(records);
        } catch (error) {
          console.error('[MedicalRecordModal] Error loading history:', error);
        } finally {
          setLoadingHistory(false);
        }
      };
      loadHistory();
      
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

  const handleSubmit = async () => {
    if (!recordData.chief_complaint.trim()) {
      Alert.alert('Error', 'Chief Complaint is required.');
      return;
    }
    
    // Prepare data for submission
    const submissionData = { 
      ...recordData,
      record_id: editingRecordId 
    };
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

  const [selectedPreviewUri, setSelectedPreviewUri] = useState<string | null>(null);
  const [prescriptionMode, setPrescriptionMode] = useState<'LABS' | 'RX' | null>(null);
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
    const followUpStr = data.follow_up_date ? dayjs(data.follow_up_date).format('MMM DD, YYYY') : '___________';

    const html = `
      <html>
        <head>
          <style>
            @page { size: A5 portrait; margin: 10mm; }
            body { font-family: 'serif'; padding: 20px; color: black; line-height: 1.4; }
            .header { text-align: center; margin-bottom: 20px; }
            .doctor-name { font-size: 18px; font-weight: bold; text-transform: uppercase; margin: 0; }
            .qualification { font-size: 11px; font-style: italic; margin-top: 3px; }
            .divider { border-bottom: 2px solid black; margin: 8px 0 15px 0; }
            .grid { display: flex; flex-wrap: wrap; margin-bottom: 15px; font-size: 13px; }
            .grid-item { border-bottom: 1px solid black; padding-bottom: 2px; margin-bottom: 8px; }
            .content { min-height: 320px; position: relative; margin-top: 15px; }
            .rx { font-size: 36px; position: absolute; left: 0; top: 0; font-family: 'serif'; }
            .notes { margin-left: 45px; margin-top: 25px; font-size: 14px; }
            .section-label { font-weight: bold; text-decoration: underline; margin-top: 15px; font-size: 13px; }
            .footer { margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; }
            .signature { text-align: right; border-top: 1px solid black; min-width: 160px; padding-top: 4px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div style="display: flex; flex-direction: row; align-items: center; justify-content: flex-start; margin-bottom: 6px;">
                 <img src="${clinicLogoBase64}" style="width: 60px; height: 60px; object-fit: contain; margin-right: 12px; flex-shrink: 0;" />
               <div style="text-align: left; flex: 1;">
                 <h1 class="doctor-name">${doctorFullName}</h1>
                 <div class="qualification">${doctorSpecialization}</div>
               </div>
            </div>
          </div>
          <div class="divider"></div>
          <div class="grid">
            <div style="width: 65%" class="grid-item">Name: ${patient?.fullName || '____________________'}</div>
            <div style="width: 25%; margin-left: auto" class="grid-item">Age: ${calculateAge(patient?.dateOfBirth)}</div>
            <div style="width: 65%" class="grid-item">Address: ${patient?.address || '____________________'}</div>
            <div style="width: 25%; margin-left: auto" class="grid-item">Date: ${printDate}</div>
          </div>
          <div class="content">
            <div class="rx">℞</div>
            <div class="notes">
              ${mode === 'LABS' && data.plan_diagnostics ? `
                <div class="section-label">DIAGNOSTICS & LABORATORY:</div>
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
            <div style="margin-bottom: 12px">Next Follow Up: <b>${followUpStr}</b></div>
            <div class="signature">
              <b>${doctorFullName}</b><br>
              Licence No. 0154574<br>
              PTR No. 1787609
            </div>
          </div>
        </body>
      </html>
    `;
    await Print.printAsync({ html });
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
          <View style={styles.modalHeader}>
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
                onPress={handleSubmit} 
                style={[styles.modalSaveBtn, (!recordData.chief_complaint.trim() || submitting) && styles.saveBtnDisabled]}
                disabled={submitting || !recordData.chief_complaint.trim()}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
            {/* Historical Records Section */}
            {history.length > 0 && (
              <View style={styles.historyContainer}>
                <TouchableOpacity 
                  style={styles.historyHeader} 
                  onPress={() => setShowHistory(!showHistory)}
                >
                  <View style={styles.historyHeaderLeft}>
                    <MaterialIcons name="history" size={20} color="#64748b" />
                    <Text style={styles.historyTitle}>Previous Records ({history.length})</Text>
                  </View>
                  <MaterialIcons 
                    name={showHistory ? "expand-less" : "expand-more"} 
                    size={24} 
                    color="#64748b" 
                  />
                </TouchableOpacity>

                {showHistory && (
                  <View style={styles.historyContent}>
                    {history.map((rec, index) => {
                      const isLastVisit = index === 0;
                      return (
                        <View key={rec.record_id} style={styles.historyCard}>
                          <View style={[styles.historyCardHeader, { borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12, marginBottom: 12 }]}>
                            <View style={styles.historyCardTimeRow}>
                              <Text style={[styles.historyCardDate, { fontSize: 16 }]}>
                                {dayjs(rec.visit_date).format('MMMM DD, YYYY')}
                                {rec.visit_time ? ` @ ${rec.visit_time}` : ''}
                              </Text>
                              {isLastVisit && (
                                <View style={styles.lastVisitBadge}>
                                  <Text style={styles.lastVisitText}>LAST VISIT</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.historyCardDoctor}>
                              Dr. {rec.doctor_last_name || 'MD'}
                            </Text>
                          </View>

                          {/* Chief Complaint */}
                          <View style={styles.inputGroup}>
                            <Text style={styles.label}>Chief Complaint</Text>
                            <TextInput
                              style={[styles.input, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.chief_complaint || 'N/A'}
                              editable={false}
                              multiline
                            />
                          </View>

                          {/* Vitals Section */}
                          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Vitals & Measurements</Text>
                          <View style={styles.grid}>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>Weight (kg)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.weight_kg?.toString() || '--'} editable={false} />
                            </View>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>Height (cm)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.height_cm?.toString() || '--'} editable={false} />
                            </View>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>BP (mmHg)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.systolic_bp && rec.vitals?.diastolic_bp ? `${rec.vitals.systolic_bp}/${rec.vitals.diastolic_bp}` : '--'} editable={false} />
                            </View>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>HR (bpm)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.heart_rate_bpm?.toString() || '--'} editable={false} />
                            </View>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>RR (b/min)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.respiratory_rate_bpm?.toString() || '--'} editable={false} />
                            </View>
                            <View style={styles.gridItem}>
                               <Text style={styles.gridLabel}>Temp (°C)</Text>
                               <TextInput style={[styles.gridInput, { backgroundColor: '#f1f5f9' }]} value={rec.vitals?.temperature_c?.toString() || '--'} editable={false} />
                            </View>
                          </View>

                          {/* SOAP Section */}
                          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Clinical (SOAP)</Text>
                          
                          <View style={styles.soapGroup}>
                            <Text style={styles.soapLabel}>S: Subjective</Text>
                            <TextInput
                              style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.subjective || 'None recorded.'}
                              editable={false}
                              multiline
                            />
                          </View>

                          <View style={styles.soapGroup}>
                            <Text style={styles.soapLabel}>O: Objective</Text>
                            <TextInput
                              style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.objective || 'None recorded.'}
                              editable={false}
                              multiline
                            />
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
                              <TextInput
                                style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                                value={rec.assessment || 'None recorded.'}
                                editable={false}
                                multiline
                              />
                            </View>
                          </View>

                          {/* Plan Section */}
                          <View style={styles.rowBetween}>
                            <View style={styles.row}>
                              <Text style={styles.rxSymbol}>℞</Text>
                              <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Plan & Management</Text>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                              <TouchableOpacity 
                                style={styles.previewBtn} 
                                onPress={() => handlePrintPrescription('LABS', rec)}
                              >
                                <MaterialIcons name="science" size={16} color="#3b82f6" />
                                <Text style={styles.previewBtnText}>Print Labs</Text>
                              </TouchableOpacity>
                              <TouchableOpacity 
                                style={styles.previewBtn} 
                                onPress={() => handlePrintPrescription('RX', rec)}
                              >
                                <MaterialIcons name="medication" size={16} color="#3b82f6" />
                                <Text style={styles.previewBtnText}>Print Rx</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                          
                          <View style={styles.inputGroup}>
                            <Text style={styles.planLabel}>DIAGNOSTICS</Text>
                            <TextInput
                              style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.plan_diagnostics || 'None recorded.'}
                              editable={false}
                              multiline
                            />
                          </View>

                          <View style={styles.inputGroup}>
                            <Text style={styles.planLabel}>MEDICATION</Text>
                            <TextInput
                              style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.plan_medications || 'None recorded.'}
                              editable={false}
                              multiline
                            />
                          </View>

                          <View style={styles.inputGroup}>
                            <Text style={styles.label}>Special Instructions</Text>
                            <TextInput
                              style={[styles.input, styles.textAreaSm, { backgroundColor: '#f1f5f9', color: '#475569' }]}
                              value={rec.plan_instructions || 'None recorded.'}
                              editable={false}
                              multiline
                            />
                          </View>

                          {/* Laboratory Results */}
                          <View style={[styles.inputGroup, { marginTop: 16, backgroundColor: '#f0f9ff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#bae6fd' }]}>
                            <View style={[styles.row, { alignItems: 'center', marginBottom: 10 }]}>
                              <MaterialIcons name="science" size={18} color="#0369a1" style={{ marginRight: 6 }} />
                              <Text style={[styles.label, { marginBottom: 0, color: '#0369a1' }]}>Laboratory & Diagnostic Results</Text>
                            </View>
                            
                            {(!rec.lab_requests && !rec.document_url && !(rec.attachment_urls?.length > 0)) ? (
                              <TextInput
                                style={[styles.input, styles.textAreaSm, { backgroundColor: '#e0f2fe', color: '#0c4a6e', borderColor: '#7dd3fc' }]}
                                value="None recorded."
                                editable={false}
                                multiline
                              />
                            ) : (
                              <>
                                {rec.lab_requests ? (
                                  <TextInput
                                    style={[styles.input, styles.textAreaSm, { backgroundColor: '#e0f2fe', color: '#0c4a6e', borderColor: '#7dd3fc' }]}
                                    value={rec.lab_requests}
                                    editable={false}
                                    multiline
                                  />
                                ) : null}
                                {(rec.document_url || rec.attachment_urls?.length > 0) && (
                                  <View style={[styles.attachmentsList, rec.lab_requests ? { marginTop: 10 } : {}]}>
                                    {rec.document_url && (
                                      <TouchableOpacity 
                                        style={styles.attachmentChip}
                                        onPress={() => Linking.openURL(rec.document_url!.startsWith('http') ? rec.document_url! : `${API_URL}/${rec.document_url}`)}
                                      >
                                        <MaterialIcons name="insert-drive-file" size={16} color="#3b82f6" />
                                        <Text style={styles.attachmentText} numberOfLines={1}>Result (Main)</Text>
                                      </TouchableOpacity>
                                    )}
                                    {rec.attachment_urls?.map((url: string, idx: number) => (
                                      <TouchableOpacity 
                                        key={idx} 
                                        style={styles.attachmentChip}
                                        onPress={() => Linking.openURL(url.startsWith('http') ? url : `${API_URL}/${url}`)}
                                      >
                                        <MaterialIcons name="insert-drive-file" size={16} color="#3b82f6" />
                                        <Text style={styles.attachmentText} numberOfLines={1}>Result {idx + 1}</Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                )}
                              </>
                            )}
                          </View>

                          {/* Follow-up */}
                          {rec.follow_up_date && (
                            <View style={[styles.inputGroup, { marginTop: 8 }]}>
                              <Text style={styles.label}>Scheduled Follow-up</Text>
                              <View style={[styles.input, { backgroundColor: '#eef2ff', borderColor: '#c7d2fe', flexDirection: 'row', alignItems: 'center' }]}>
                                <MaterialIcons name="event" size={20} color="#6366f1" style={{ marginRight: 8 }} />
                                <Text style={{ color: '#4338ca', fontWeight: '600' }}>
                                  {dayjs(rec.follow_up_date).format('MMMM DD, YYYY')}
                                </Text>
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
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
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Weight (kg)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.weight_kg}
                    onChangeText={val => updateVitals('weight_kg', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Height (cm)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.height_cm}
                    onChangeText={val => updateVitals('height_cm', val)}
                    editable={user?.role !== 'DOCTOR'}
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
                      editable={user?.role !== 'DOCTOR'}
                    />
                    <Text style={{ marginHorizontal: 4, color: '#94a3b8' }}>/</Text>
                    <TextInput
                      style={[styles.gridInput, { flex: 1 }]}
                      keyboardType="numeric"
                      placeholder="Dia"
                      value={recordData.vitals.diastolic_bp}
                      onChangeText={val => updateVitals('diastolic_bp', val)}
                      editable={user?.role !== 'DOCTOR'}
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
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>RR (b/min)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.respiratory_rate_bpm}
                    onChangeText={val => updateVitals('respiratory_rate_bpm', val)}
                    editable={user?.role !== 'DOCTOR'}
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
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>SpO2 (%)</Text>
                  <TextInput
                    style={styles.gridInput}
                    keyboardType="numeric"
                    value={recordData.vitals.oxygen_saturation_pct}
                    onChangeText={val => updateVitals('oxygen_saturation_pct', val)}
                    editable={user?.role !== 'DOCTOR'}
                  />
                </View>
                <View style={styles.gridItem} />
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
              <View style={styles.rowBetween}>
                <View style={styles.row}>
                  <Text style={styles.rxSymbol}>℞</Text>
                  <Text style={styles.sectionTitle}>Plan & Management</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity 
                    style={styles.previewBtn} 
                    onPress={() => { setPrescriptionMode('LABS'); setIsPrescriptionModalOpen(true); }}
                  >
                    <MaterialIcons name="science" size={16} color="#3b82f6" />
                    <Text style={styles.previewBtnText}>A5 Labs</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.previewBtn} 
                    onPress={() => { setPrescriptionMode('RX'); setIsPrescriptionModalOpen(true); }}
                  >
                    <MaterialIcons name="medication" size={16} color="#3b82f6" />
                    <Text style={styles.previewBtnText}>A5 Rx</Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.planLabel}>DIAGNOSTICS</Text>
                <TextInput
                  style={[styles.input, styles.textAreaSm]}
                  multiline
                  placeholder="Requested tests (CBC, X-Ray, etc.)"
                  value={recordData.plan_diagnostics}
                  onChangeText={txt => setRecordData(prev => ({ ...prev, plan_diagnostics: txt }))}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.planLabel}>MEDICATION</Text>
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

            {/* Read-Only History Section */}
            {(recordHistory && recordHistory.length > 0) ? (
              <View style={[styles.section, { backgroundColor: '#f8fafc', borderTopWidth: 4, borderTopColor: '#e2e8f0', paddingBottom: 30 }]}>
                <View style={styles.row}>
                  <MaterialIcons name="history" size={20} color="#64748b" style={{ marginRight: 8, marginTop: -2 }} />
                  <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Previous Entries</Text>
                  <View style={{ backgroundColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 8 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>{recordHistory.length}</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16, marginTop: 4 }}>
                  Historical records for this clinical case
                </Text>

                {recordHistory.map((historyRecord: any) => (
                  <View key={historyRecord.record_id} style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 }}>
                      <Text style={{ fontWeight: '700', fontSize: 15, color: '#334155' }}>
                        {dayjs(historyRecord.visit_date).format('MMMM DD, YYYY')}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748b', backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontWeight: '700' }}>
                        READ-ONLY
                      </Text>
                    </View>

                    {historyRecord.chief_complaint ? (
                      <View style={{ marginBottom: 10 }}>
                        <Text style={{ fontSize: 11, color: '#94a3b8', fontWeight: '800', marginBottom: 2 }}>CHIEF COMPLAINT</Text>
                        <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>{historyRecord.chief_complaint}</Text>
                      </View>
                    ) : null}
                    
                    {historyRecord.subjective ? (
                      <View style={{ marginBottom: 10 }}>
                        <Text style={{ fontSize: 11, color: '#94a3b8', fontWeight: '800', marginBottom: 2 }}>SUBJECTIVE / HISTORY</Text>
                        <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>{historyRecord.subjective}</Text>
                      </View>
                    ) : null}

                    {historyRecord.assessment ? (
                      <View style={{ marginBottom: 10 }}>
                        <Text style={{ fontSize: 11, color: '#94a3b8', fontWeight: '800', marginBottom: 2 }}>ASSESSMENT / DIAGNOSIS</Text>
                        <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>{historyRecord.assessment}</Text>
                      </View>
                    ) : null}

                     {(historyRecord.plan_medications || historyRecord.plan_instructions) ? (
                      <View style={{ marginBottom: 10 }}>
                        <Text style={{ fontSize: 11, color: '#94a3b8', fontWeight: '800', marginBottom: 2 }}>PLAN & MANAGEMENT</Text>
                        <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>
                          {[historyRecord.plan_medications, historyRecord.plan_instructions].filter(Boolean).join('\n')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}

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
              
              <ScrollView 
                style={{ flex: 1, backgroundColor: '#f1f5f9' }} 
                contentContainerStyle={{ padding: 12 }}
              >
                 <View style={styles.prescriptionPad}>
                    <View style={styles.padHeader}>
                        <View style={styles.padHeaderContent}>
                          <View style={{ marginRight: 12 }}>
                            <Image 
                              source={clinicLogoPng} 
                              style={{ width: 48, height: 48, resizeMode: 'contain' }} 
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                             <Text style={[styles.padDoctorName, { textAlign: 'left' }]}>{doctorFullName}</Text>
                             <Text style={[styles.padQualification, { textAlign: 'left' }]}>{doctorSpecialization}</Text>
                          </View>
                        </View>
                        <View style={styles.padDivider} />
                    </View>

                    <View style={styles.padGrid}>
                       <View style={styles.padRow}>
                          <Text numberOfLines={1} style={[styles.padText, { flex: 1 }]}><Text style={{ fontWeight: '700' }}>Name:</Text> {patient?.fullName || '________________'}</Text>
                       </View>
                       <View style={[styles.padRow, { marginTop: 4 }]}>
                          <Text style={[styles.padText, { flex: 0.4 }]}><Text style={{ fontWeight: '700' }}>Age:</Text> {calculateAge(patient?.dateOfBirth)}</Text>
                          <Text style={[styles.padText, { flex: 0.2, marginLeft: 8 }]}><Text style={{ fontWeight: '700' }}>Sex:</Text> ___</Text>
                          <Text style={[styles.padText, { flex: 0.4, marginLeft: 8 }]} numberOfLines={1}><Text style={{ fontWeight: '700' }}>Date:</Text> {dayjs().format('MMM DD, YYYY')}</Text>
                       </View>
                    </View>

                    <View style={styles.padContent}>
                       <Text style={styles.padRx}>℞</Text>
                       <View style={{ marginLeft: 35, marginTop: 10 }}>
                          {prescriptionMode === 'LABS' && recordData.plan_diagnostics ? (
                            <View style={{ marginBottom: 12 }}>
                               <Text style={styles.padLabel}>DIAGNOSTICS:</Text>
                               <Text style={styles.padBody} numberOfLines={5}>{recordData.plan_diagnostics}</Text>
                            </View>
                          ) : null}
                          {prescriptionMode === 'RX' && recordData.plan_medications ? (
                            <View>
                               <Text style={styles.padLabel}>MEDICATION:</Text>
                               <Text style={styles.padBody} numberOfLines={10}>{recordData.plan_medications}</Text>
                            </View>
                          ) : null}
                       </View>
                    </View>

                    <View style={styles.padFooter}>
                       <View>
                          <Text style={[styles.padText, { borderBottomWidth: 1, borderColor: '#000', paddingBottom: 2, fontSize: 10 }]}>
                             Next Follow Up: {recordData.follow_up_date ? dayjs(recordData.follow_up_date).format('MMM DD, YYYY') : '___________'}
                          </Text>
                       </View>
                       <View style={{ alignItems: 'flex-end', marginTop: 15 }}>
                          <Text style={[styles.padDoctorName, { fontSize: 11, borderTopWidth: 1, borderColor: '#000', paddingTop: 2 }]}>
                             DR. JONAH CHRISTI MIÑOZA-ANCOG
                          </Text>
                          <Text style={styles.padFooterInfo}>Licence No. 0154574 | PTR No. 1787609</Text>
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
    backgroundColor: '#ffffff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    width: '100%',
    zIndex: 1000,
    ...Platform.select({
      ios: { paddingTop: 44 + 8 },
      android: { paddingTop: 8 },
      web: { paddingTop: 12 },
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
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  modalSaveBtn: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  saveBtnDisabled: {
    backgroundColor: '#94a3b8',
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
    flexWrap: 'wrap',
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
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  rxSymbol: {
    fontSize: 28,
    fontWeight: '500',
    color: '#0f172a',
    marginRight: 10,
    marginTop: -4,
  },
  planLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
    textTransform: 'uppercase',
    marginBottom: 6,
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
    lineHeight: 14,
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
    padding: 12,
    gap: 12,
    backgroundColor: '#fff',
  },
  historyCard: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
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
});

