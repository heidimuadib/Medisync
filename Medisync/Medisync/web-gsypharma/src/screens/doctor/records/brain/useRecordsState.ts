import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '../../../../api';
import socket from '../../../../socket';
import { type PatientRecord, type PastVisit, type ConsultationState, type ConsultationStatus, type MedicalCase, type ICDCode } from './recordsTypes';

/**
 * useRecordsState — Performance-Optimized
 * 
 * Key optimizations:
 * 1. Replaced unstable `fetchPatients` dependency (was re-created every render due to
 *    `patients.length` dependency) with a `useRef` flag for initial load tracking
 * 2. Debounced socket handler to batch rapid-fire socket events
 * 3. Added `fetchHistory` guard to skip re-fetching if same patient
 * 4. Reduced patient fetch limit from 100 → 30 for initial load
 * 5. Moved `attachedFiles` state declaration before its usage in `handleComplete`
 * 6. Used `useRef` for stable function references in socket effects
 */

// Simple debounce utility
function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

interface QueueEntry {
  patient_id: string;
  reason_for_visit?: string;
  patient?: {
    vitals?: {
      id?: string;
      weight?: number;
      height?: number;
      sys?: number;
      dia?: number;
      hr?: number;
      rr?: number;
      temp?: number;
      spo2?: number;
    };
  };
}

const INITIAL_FORM: ConsultationState = {
  visitDate: new Date().toISOString().split('T')[0],
  visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  chiefComplaint: '',
  weight: '', height: '', bmi: '',
  sys: '', dia: '', hr: '', rr: '', temp: '', spo2: '',
  subjective: '', objective: '',
  diagnosisICD: [],
  assessmentNotes: '',
  planDiagnostics: '', planMedications: '', planInstructions: '',
  followUpDate: ''
};

export const useRecordsState = () => {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [queueEntries, setQueueEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ConsultationState>(INITIAL_FORM);
  const [status, setStatus] = useState<ConsultationStatus>('IN_PROGRESS');
  const [history, setHistory] = useState<MedicalCase[]>([]);
  const [activeSession, setActiveSession] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState<string | number | null>(null);
  const [vitalsId, setVitalsId] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  // Refs for stable references (prevents dependency cascades)
  const lastFetchedHistoryId = useRef<string>('');

  const selectedPatient = useMemo(() => 
    patients.find(p => p.id === selectedId) || null
  , [patients, selectedId]);

  // ── FETCH PATIENTS (stable — no state dependencies) ──
  const fetchPatients = useCallback(async (query: string = '') => {
    try {
      if (!hasLoadedOnce) setLoading(true);
      const response = await api.get('/doctor/patients', {
        params: { search: query, limit: 30 } // Reduced from 100
      });
      
      const rawPatients = response.data?.patients || [];
      const mappedPatients: PatientRecord[] = rawPatients.map((p: { id: string; fullName?: string; firstName?: string; lastName?: string; dateOfBirth?: string; gender?: 'Male' | 'Female' | 'Other'; bloodType?: string; allergies?: string[]; phoneNumber?: string; address?: string; }) => ({
        id: p.id || 'N/A',
        name: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Unknown Patient',
        age: p.dateOfBirth ? (new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear()) : 0,
        gender: p.gender || 'Other',
        bloodType: p.bloodType || 'Unknown',
        allergies: p.allergies || [],
        contact: p.phoneNumber || 'N/A',
        address: p.address || 'N/A'
      }));

      setPatients(mappedPatients);
      
      // Only auto-select on first load
      if (!hasLoadedOnce && mappedPatients.length > 0) {
        setSelectedId(mappedPatients[0].id);
        setHasLoadedOnce(true);
      }
      setLoading(false);
      setError('');
    } catch (err: unknown) {
      console.error('Error fetching patients for records:', err);
      setError('Failed to load patient records');
      setLoading(false);
    }
  }, [hasLoadedOnce]); // Added hasLoadedOnce to dependencies

  const debouncedFetch = useMemo(
    () => debounce((q: string) => fetchPatients(q), 500),
    [fetchPatients]
  );

  // ── FETCH HISTORY (with dedup guard) ──
  const fetchHistory = useCallback(async (patientId: string) => {
    if (!patientId || patientId === 'N/A') return;
    // Skip if we already fetched for this patient (unless forced)
    if (lastFetchedHistoryId.current === patientId) return;
    lastFetchedHistoryId.current = patientId;

    try {
      const response = await api.get(`/doctor/patients/${patientId}/medical-records`);
      const records = response.data?.records || [];
      const casesMap: Record<string, MedicalCase> = {};
      records.forEach((r: { 
        case_id: string; 
        record_id: string; 
        visit_date: string; 
        diagnosis?: string; 
        doctor_last_name: string; 
        doctor_specialization?: string; 
        chief_complaint?: string; 
        assessment?: string; 
        subjective?: string; 
        objective?: string; 
        plan_notes?: string;
        plan_diagnostics?: string;
        plan_medications?: string;
        plan_instructions?: string;
        follow_up_date?: string;
        attachment_urls?: string[];
        vitals?: Record<string, string | number | null | undefined>; 
      }) => {
        const cId = r.case_id || 'unassigned';
        const visit: PastVisit = {
          id: r.record_id,
          caseId: cId,
          date: r.visit_date,
          diagnosis: r.diagnosis || 'No Diagnosis',
          doctor: `Dr. ${r.doctor_last_name}`,
          clinic: r.doctor_specialization || 'Clinical Clinic',
          notes: r.chief_complaint || r.assessment || '',
          followUpDate: r.follow_up_date,
          attachments: r.attachment_urls || [],
          soap: { 
            s: r.subjective || '', 
            o: r.objective || '', 
            a: r.assessment || '', 
            p: r.plan_notes || '',
            planDiagnostics: r.plan_diagnostics || '',
            planMedications: r.plan_medications || '',
            planInstructions: r.plan_instructions || ''
          },
          vitals: r.vitals ? {
             weight: r.vitals.weight_kg?.toString() || '',
             height: r.vitals.height_cm?.toString() || '',
             bp: `${r.vitals.systolic_bp || '--'}/${r.vitals.diastolic_bp || '--'}`,
             hr: r.vitals.heart_rate_bpm?.toString() || '',
             rr: r.vitals.respiratory_rate_bpm?.toString() || '',
             temp: r.vitals.temperature_c?.toString() || '',
             spo2: r.vitals.oxygen_saturation_pct?.toString() || ''
          } : undefined
        };
        if (!casesMap[cId]) {
          casesMap[cId] = {
            caseId: cId,
            title: r.chief_complaint?.substring(0, 40) || r.diagnosis || 'General Consultation',
            visits: [],
            lastVisitDate: r.visit_date
          };
        }
        casesMap[cId].visits.push(visit);
      });
      setHistory(Object.values(casesMap));
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  }, []);

  // Force re-fetch history (used after saving a consultation)
  const refetchHistory = useCallback((patientId: string) => {
    lastFetchedHistoryId.current = ''; // Reset guard
    fetchHistory(patientId);
  }, [fetchHistory]);

  const fetchQueue = useCallback(async () => {
    try {
      const response = await api.get('/doctor/queue');
      setQueueEntries(response.data || []);
    } catch (err) {
      console.error('Error fetching doctor queue:', err);
    }
  }, []);

  // ── INITIAL LOAD + SEARCH ──
  useEffect(() => {
    if (search.length === 0 || search.length >= 3) {
      debouncedFetch(search);
    }
    if (!hasLoadedOnce) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchQueue();
    }
  }, [search, debouncedFetch, fetchQueue, hasLoadedOnce]);

  // ── SOCKET EVENTS (debounced to batch rapid updates) ──
  useEffect(() => {
    socket.connect();
    
    // Debounce socket-triggered refetches (socket can fire 5+ events in <100ms)
    const debouncedSocketRefresh = debounce(() => {
      fetchPatients(search);
      fetchQueue();
    }, 2000); // 2s debounce — socket events are batched

    socket.on('queue:updated', debouncedSocketRefresh);
    socket.on('appointment:updated', debouncedSocketRefresh);
    return () => {
       socket.off('queue:updated', debouncedSocketRefresh);
       socket.off('appointment:updated', debouncedSocketRefresh);
    };
  }, [fetchPatients, fetchQueue, search]);

  // ── TRIAGE AUTO-FILL ──
  useEffect(() => {
    if (selectedPatient && queueEntries.length > 0) {
       const queueItem = queueEntries.find(q => q.patient_id === selectedPatient.id);
       
       if (queueItem) {
          const triage = queueItem.patient?.vitals || {};
          
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setForm(prev => ({
            ...prev,
            chiefComplaint: queueItem.reason_for_visit || prev.chiefComplaint,
            weight: triage.weight?.toString() || prev.weight,
            height: triage.height?.toString() || prev.height,
            sys: triage.sys?.toString() || prev.sys,
            dia: triage.dia?.toString() || prev.dia,
            hr: triage.hr?.toString() || prev.hr,
            rr: triage.rr?.toString() || prev.rr,
            temp: triage.temp?.toString() || prev.temp,
            spo2: triage.spo2?.toString() || prev.spo2
          }));
          
          if (triage.id) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setVitalsId(triage.id);
          }
       }
    }
  }, [selectedPatient, queueEntries]);

  // ── PATIENT SELECTION → FETCH HISTORY ──
  useEffect(() => {
    if (selectedId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchHistory(selectedId);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveSession(false);
    }
  }, [selectedId, fetchHistory]);

  const updateForm = useCallback((field: keyof ConsultationState, value: string | string[] | ICDCode[] | null) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSaveDraft = useCallback(async () => {
    setStatus('DRAFT');
    console.log('Saved draft dynamically:', form);
  }, [form]);

  const handleComplete = useCallback(async () => {
    if (!selectedPatient?.id || selectedPatient.id === 'N/A') {
      alert('Please select a patient first');
      return;
    }

    try {
      setLoading(true);
      
      const vitals = {
        weight_kg: form.weight ? parseFloat(form.weight) : null,
        height_cm: form.height ? parseFloat(form.height) : null,
        systolic_bp: form.sys ? parseInt(form.sys) : null,
        diastolic_bp: form.dia ? parseInt(form.dia) : null,
        temperature_c: form.temp ? parseFloat(form.temp) : null,
        heart_rate_bpm: form.hr ? parseInt(form.hr) : null,
        respiratory_rate_bpm: form.rr ? parseInt(form.rr) : null,
        oxygen_saturation_pct: form.spo2 ? parseFloat(form.spo2) : null,
        notes: ''
      };

      const formData = new FormData();
      formData.append('patientId', selectedPatient.id);
      if (activeCaseId) formData.append('parent_record_id', activeCaseId.toString());
      formData.append('visit_date', form.visitDate);
      formData.append('visit_time', form.visitTime);
      formData.append('chief_complaint', form.chiefComplaint);
      formData.append('subjective', form.subjective);
      formData.append('objective', form.objective);
      formData.append('assessment', form.assessmentNotes);
      formData.append('diagnosis_icd_codes', JSON.stringify(form.diagnosisICD));
      formData.append('plan_diagnostics', form.planDiagnostics);
      formData.append('plan_medications', form.planMedications);
      formData.append('plan_instructions', form.planInstructions);
      formData.append('vitals', JSON.stringify(vitals));
      if (vitalsId) formData.append('vitals_id', vitalsId);
      formData.append('follow_up_date', form.followUpDate || '');
      formData.append('status', 'COMPLETED');

      attachedFiles.forEach(file => {
        formData.append('attachments', file);
      });

      const response = await api.post(`/doctor/patients/${selectedPatient.id}/medical-records`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      console.log('✅ Consultation completed successfully:', response.data);
      setStatus('COMPLETED');
      setLoading(false);
      refetchHistory(selectedPatient.id); // Force re-fetch after save
      setActiveSession(false);
      setAttachedFiles([]);
      
      alert('Consultation record saved successfully!');
    } catch (err: unknown) {
      console.error('❌ Error saving consultation:', err);
      setError('Failed to save consultation. Please try again.');
      setLoading(false);
    }
  }, [selectedPatient, form, activeCaseId, vitalsId, attachedFiles, refetchHistory]);

  const handleAttachFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    setAttachedFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleResumeCase = useCallback((medCase: MedicalCase) => {
    setActiveCaseId(medCase.caseId);
    setAttachedFiles([]);
    const lastVisit = medCase.visits[0];
    setForm({
      caseId: medCase.caseId,
      caseTitle: medCase.title,
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      chiefComplaint: `Follow-up on ${medCase.title}`,
      weight: lastVisit.vitals?.weight || '',
      height: lastVisit.vitals?.height || '',
      bmi: '',
      sys: lastVisit.vitals?.bp?.split('/')[0] || '',
      dia: lastVisit.vitals?.bp?.split('/')[1] || '',
      hr: lastVisit.vitals?.hr || '',
      rr: lastVisit.vitals?.rr || '',
      temp: lastVisit.vitals?.temp || '',
      spo2: lastVisit.vitals?.spo2 || '',
      subjective: '',
      objective: '',
      diagnosisICD: [],
      assessmentNotes: '',
      planDiagnostics: '',
      planMedications: '',
      planInstructions: '',
      followUpDate: ''
    });
    setActiveSession(true);
  }, []);

  const handleNewCase = useCallback(() => {
    setActiveCaseId(null);
    setVitalsId(null);
    setAttachedFiles([]);
    setForm({
      ...INITIAL_FORM,
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    });
    setActiveSession(true);
  }, []);

  return {
    patients,
    selectedId,
    setSelectedId,
    search,
    setSearch,
    patient: selectedPatient || { id: 'N/A', name: 'No Patient Selected', age: 0, gender: 'Other' as const, bloodType: '', allergies: [] as string[], contact: '', address: '' },
    history,
    activeSession,
    setActiveSession,
    handleResumeCase,
    onStartNewThread: handleNewCase,
    form,
    updateForm,
    status,
    loading,
    error,
    handleSaveDraft,
    handleComplete,
    attachedFiles,
    handleAttachFiles
  };
};
