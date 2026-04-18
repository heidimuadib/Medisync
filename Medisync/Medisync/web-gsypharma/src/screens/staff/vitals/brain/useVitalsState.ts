import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import api from '../../../../api';

// ─── Types ──────────────────────────────────────────────────────────
export interface VitalsPatient {
  id: string;
  name: string;
  ticketNumber: string;
  queueNumber?: number;
  age: number;
  gender: string;
  lastVisitDate?: string;
  status: 'needs_vitals' | 'updated' | 'waiting';
  avatarInitials: string;
}

export interface VitalsForm {
  bp: string;        // e.g. "120/80"
  hr: string;        // heart rate bpm
  rr: string;        // respiratory rate
  temp: string;      // °C
  spo2: string;      // %
  weight: string;    // kg
  height: string;    // cm
  notes: string;
}

export interface VitalStatus {
  label: 'Normal' | 'Elevated' | 'Critical' | 'Low' | '--';
  color: string;
}

export interface VitalsHistoryRecord {
  id: string;
  patientId: string;
  patientName: string;
  recordedAt: string;
  recordedBy: string;
  bp: string;
  hr: number;
  rr: number;
  temp: number;
  spo2: number;
  weight: number;
  height: number;
  bmi: number;
  notes: string;
  overallStatus: 'normal' | 'elevated' | 'critical';
}

// ─── Status Classifiers ─────────────────────────────────────────────
export const getVitalStatus = {
  bp: (val: string): VitalStatus => {
    const parts = val.split('/').map(Number);
    if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) return { label: '--', color: '#94a3b8' };
    const [sys, dia] = parts;
    if (sys >= 180 || dia >= 120) return { label: 'Critical', color: '#ef4444' };
    if (sys >= 140 || dia >= 90) return { label: 'Elevated', color: '#f59e0b' };
    if (sys < 90 || dia < 60) return { label: 'Low', color: '#a78bfa' };
    return { label: 'Normal', color: '#10b981' };
  },
  hr: (val: string): VitalStatus => {
    const v = Number(val);
    if (!v) return { label: '--', color: '#94a3b8' };
    if (v > 120 || v < 50) return { label: 'Critical', color: '#ef4444' };
    if (v > 100) return { label: 'Elevated', color: '#f59e0b' };
    if (v < 60) return { label: 'Low', color: '#a78bfa' };
    return { label: 'Normal', color: '#10b981' };
  },
  temp: (val: string): VitalStatus => {
    const v = Number(val);
    if (!v) return { label: '--', color: '#94a3b8' };
    if (v >= 39.5) return { label: 'Critical', color: '#ef4444' };
    if (v >= 37.5) return { label: 'Elevated', color: '#f59e0b' };
    if (v < 36.0) return { label: 'Low', color: '#a78bfa' };
    return { label: 'Normal', color: '#10b981' };
  },
  spo2: (val: string): VitalStatus => {
    const v = Number(val);
    if (!v) return { label: '--', color: '#94a3b8' };
    if (v < 90) return { label: 'Critical', color: '#ef4444' };
    if (v < 95) return { label: 'Low', color: '#a78bfa' };
    return { label: 'Normal', color: '#10b981' };
  },
  rr: (val: string): VitalStatus => {
    const v = Number(val);
    if (!v) return { label: '--', color: '#94a3b8' };
    if (v > 30 || v < 8) return { label: 'Critical', color: '#ef4444' };
    if (v > 20) return { label: 'Elevated', color: '#f59e0b' };
    return { label: 'Normal', color: '#10b981' };
  },
};

const EMPTY_FORM: VitalsForm = {
  bp: '', hr: '', rr: '', temp: '', spo2: '', weight: '', height: '', notes: ''
};

// ─── Helper: Map raw API patient → VitalsPatient ────────────────────
const mapPatient = (p: any): VitalsPatient => {
  const pat = p.patient || p;
  
  // Extract Name
  const firstName = pat.firstName || pat.first_name || p.patient_first_name || p.first_name || '';
  const lastName = pat.lastName || pat.last_name || p.patient_last_name || p.last_name || '';
  const providedName = pat.patientName || p.patientName || pat.patient_name || p.patient_name || pat.fullName || p.fullName || pat.name || p.name || pat.full_name || p.full_name;
  
  let fullName = providedName || `${firstName} ${lastName}`.trim();
  if (!fullName || fullName === 'null null') fullName = 'Unknown';
  
  // Extract DOB / Age
  const dob = pat.dateOfBirth || pat.dob || pat.date_of_birth || p.patient_dob || p.date_of_birth || p.dob || '';
  const age = dob ? new Date().getFullYear() - new Date(dob).getFullYear() : (pat.age || p.age || 0);
  
  // Extract Gender
  const gender = pat.gender || p.patient_gender || p.gender || pat.sex || p.sex || 'Other';
  
  // Extract Queue / Ticket Number
  const qNum = pat.queueNumber || pat.queue_number || p.queueNumber || p.queue_number || pat.ticketNumber || p.ticketNumber || pat.ticket_number || p.ticket_number;

  return {
    id: pat.id || p.id,
    name: fullName,
    ticketNumber: qNum ? String(qNum) : 'N/A',
    queueNumber: qNum ? Number(qNum) : undefined,
    age,
    gender,
    lastVisitDate: pat.lastVisitDate || p.createdAt || p.created_at,
    status: pat.vitalsRecorded || pat.vitals_recorded || p.vitalsRecorded || p.vitals_recorded ? 'updated' : 'needs_vitals',
    avatarInitials: fullName !== 'Unknown' 
      ? fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) 
      : 'P',
  };
};

const mapHistory = (r: any): VitalsHistoryRecord => ({
  id: r.id,
  patientId: r.patientId || r.patient_id,
  patientName: r.patientName || r.patient_name || 'Unknown',
  recordedAt: r.recordedAt || r.recorded_at || r.created_at || r.createdAt || new Date().toISOString(),
  recordedBy: r.recordedBy || (r.recorded_by_first_name ? `${r.recorded_by_first_name} ${r.recorded_by_last_name}` : 'Staff'),
  bp: r.bloodPressure || r.bp || (r.systolic_bp ? `${r.systolic_bp}/${r.diastolic_bp}` : '--'),
  hr: Number(r.heartRate || r.hr || r.heart_rate_bpm || 0),
  rr: Number(r.respiratoryRate || r.rr || r.respiratory_rate_bpm || 0),
  temp: Number(r.temperature || r.temp || r.temperature_c || 0),
  spo2: Number(r.oxygenSaturation || r.spo2 || r.oxygen_saturation_pct || 0),
  weight: Number(r.weight || r.weight_kg || 0),
  height: Number(r.height || r.height_cm || 0),
  bmi: Number(r.bmi || ((r.weight_kg && r.height_cm) ? (r.weight_kg / Math.pow(r.height_cm / 100, 2)) : 0)),
  notes: r.notes || '',
  overallStatus: 'normal',
});

// ─── Hook ────────────────────────────────────────────────────────────
export const useVitalsState = () => {
  const [patients, setPatients] = useState<VitalsPatient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<VitalsPatient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [vitalsForm, setVitalsForm] = useState<VitalsForm>(EMPTY_FORM);
  const [history, setHistory] = useState<VitalsHistoryRecord[]>([]);
  const [historyFilter, setHistoryFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');

  const lastFetchedPatientId = useRef<string | null>(null);
  const hasLoadedOnce = useRef(false);

  // ── BMI auto-calculation ──────────────────────────────────────────
  const bmi = useMemo(() => {
    const w = parseFloat(vitalsForm.weight);
    const h = parseFloat(vitalsForm.height) / 100;
    if (w > 0 && h > 0) return (w / (h * h)).toFixed(1);
    return '';
  }, [vitalsForm.weight, vitalsForm.height]);

  const bmiStatus = useMemo((): VitalStatus => {
    const v = parseFloat(bmi);
    if (!v) return { label: '--', color: '#94a3b8' };
    if (v < 18.5) return { label: 'Low', color: '#a78bfa' };
    if (v < 25) return { label: 'Normal', color: '#10b981' };
    if (v < 30) return { label: 'Elevated', color: '#f59e0b' };
    return { label: 'Critical', color: '#ef4444' };
  }, [bmi]);

  // ── Show toast ────────────────────────────────────────────────────
  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // ── Fetch patients ────────────────────────────────────────
  const fetchPatients = useCallback(async (query = '') => {
    try {
      if (!hasLoadedOnce.current) setPatientsLoading(true);
      const res = await api.get('/staff/patients', { params: { search: query, limit: 100 } });
      const raw = res.data?.queue || res.data?.patients || res.data || [];
      const mapped: VitalsPatient[] = Array.isArray(raw) ? raw.map(mapPatient) : [];
      
      // Deduplicate by patient name to eliminate redundant DB entries for the same person
      const uniquePatients = Array.from(new Map(mapped.map(p => [p.name.trim().toLowerCase(), p])).values());
      
      setPatients(uniquePatients);
      // Auto-select first patient on initial load
      if (!hasLoadedOnce.current && uniquePatients.length > 0) {
        setSelectedPatient(uniquePatients[0]);
      }
      hasLoadedOnce.current = true;
    } catch {
      // Fallback to mock data if API fails
      const mock: VitalsPatient[] = [
        { id: '1', name: 'Juan Dela Cruz', ticketNumber: 'A-101', age: 45, gender: 'Male', status: 'needs_vitals', avatarInitials: 'JD', lastVisitDate: new Date().toISOString() },
        { id: '2', name: 'Maria Santos', ticketNumber: 'B-045', age: 32, gender: 'Female', status: 'updated', avatarInitials: 'MS', lastVisitDate: new Date().toISOString() },
        { id: '3', name: 'Pedro Reyes', ticketNumber: 'A-103', age: 67, gender: 'Male', status: 'needs_vitals', avatarInitials: 'PR', lastVisitDate: new Date().toISOString() },
      ];
      setPatients(mock);
      if (!hasLoadedOnce.current) { setSelectedPatient(mock[0]); hasLoadedOnce.current = true; }
    } finally {
      setPatientsLoading(false);
    }
  }, []);

  // ── Fetch patient vitals history ──────────────────────────────────
  const fetchHistory = useCallback(async (patientId: string) => {
    if (lastFetchedPatientId.current === patientId) return;
    lastFetchedPatientId.current = patientId;
    setHistoryLoading(true);
    try {
      const res = await api.get(`/staff/patients/${patientId}/vitals`, { params: { filter: historyFilter } });
      const raw = res.data?.vitals || res.data?.records || res.data || [];
      setHistory(Array.isArray(raw) ? raw.map(mapHistory) : []);
    } catch {
      setHistory([]); // Graceful empty state
    } finally {
      setHistoryLoading(false);
    }
  }, [historyFilter]);

  // ── Save vitals ───────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!selectedPatient) { showToast('Please select a patient first.', 'error'); return; }
    const { bp, hr, temp, spo2 } = vitalsForm;
    if (!bp && !hr && !temp && !spo2) { showToast('Please enter at least one vital sign.', 'error'); return; }
    setSaving(true);
    try {
      let systolic_bp: number | undefined;
      let diastolic_bp: number | undefined;
      
      if (vitalsForm.bp && vitalsForm.bp.includes('/')) {
        const parts = vitalsForm.bp.split('/');
        systolic_bp = parseInt(parts[0], 10);
        diastolic_bp = parseInt(parts[1], 10);
      }

      const payload = {
        weight_kg: vitalsForm.weight ? Number(vitalsForm.weight) : undefined,
        height_cm: vitalsForm.height ? Number(vitalsForm.height) : undefined,
        systolic_bp: !isNaN(Number(systolic_bp)) ? systolic_bp : undefined,
        diastolic_bp: !isNaN(Number(diastolic_bp)) ? diastolic_bp : undefined,
        temperature_c: vitalsForm.temp ? Number(vitalsForm.temp) : undefined,
        heart_rate_bpm: vitalsForm.hr ? Number(vitalsForm.hr) : undefined,
        respiratory_rate_bpm: vitalsForm.rr ? Number(vitalsForm.rr) : undefined,
        oxygen_saturation_pct: vitalsForm.spo2 ? Number(vitalsForm.spo2) : undefined,
        notes: vitalsForm.notes,
      };
      const res = await api.post(`/staff/patients/${selectedPatient.id}/vitals`, payload);
      // Optimistic UI: prepend to history
      const newRecord: VitalsHistoryRecord = {
        id: res.data?.id || Date.now().toString(),
        patientId: selectedPatient.id,
        patientName: selectedPatient.name,
        recordedAt: new Date().toISOString(),
        recordedBy: 'You',
        bp: vitalsForm.bp, hr: Number(vitalsForm.hr), rr: Number(vitalsForm.rr),
        temp: Number(vitalsForm.temp), spo2: Number(vitalsForm.spo2),
        weight: Number(vitalsForm.weight), height: Number(vitalsForm.height),
        bmi: Number(bmi), notes: vitalsForm.notes, overallStatus: 'normal',
      };
      setHistory(prev => [newRecord, ...prev]);
      // Mark patient as updated
      setPatients(prev => prev.map(p => p.id === selectedPatient.id ? { ...p, status: 'updated' } : p));
      setVitalsForm(EMPTY_FORM);
      lastFetchedPatientId.current = null; // allow re-fetch
      showToast(`Vitals saved for ${selectedPatient.name}!`);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to save vitals. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  }, [selectedPatient, vitalsForm, bmi, showToast]);

  const handleInputChange = useCallback((field: keyof VitalsForm, value: string) => {
    setVitalsForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleClear = useCallback(() => {
    setVitalsForm(EMPTY_FORM);
  }, []);

  const handleSelectPatient = useCallback((patient: VitalsPatient) => {
    setSelectedPatient(patient);
    lastFetchedPatientId.current = null; // Force history re-fetch
  }, []);

  // ── Initial load ──────────────────────────────────────────────────
  useEffect(() => { fetchPatients(''); }, []);

  useEffect(() => {
    if (selectedPatient) fetchHistory(selectedPatient.id);
  }, [selectedPatient, historyFilter]);

  // ── Filtered patient list ─────────────────────────────────────────
  const filteredPatients = useMemo(() =>
    patients.filter(p =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase())
    ), [patients, searchQuery]);

  return {
    patients: filteredPatients,
    allPatients: patients,
    selectedPatient,
    handleSelectPatient,
    searchQuery, setSearchQuery,
    patientsLoading,
    historyLoading,
    saving,
    toast,
    vitalsForm,
    bmi,
    bmiStatus,
    handleInputChange,
    handleSave,
    handleClear,
    history,
    historyFilter, setHistoryFilter,
    fetchPatients,
  };
};
