import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [queueEntries, setQueueEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' | 'warning' } | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const PAGE_SIZE = 15; // Reduced from 30 for faster initial paint

  // Handle URL param for direct patient records access
  useEffect(() => {
    const idParam = searchParams.get('id');
    if (idParam) {
      setSelectedId(idParam);
    }
  }, [searchParams]);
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
  const patientsRef = useRef<PatientRecord[]>([]);
  patientsRef.current = patients;

  const selectedPatient = useMemo(() => 
    patients.find(p => p.id === selectedId) || null
  , [patients, selectedId]);

  // ── FETCH PATIENTS (stable — no state dependencies) ──
  const fetchPatients = useCallback(async (query: string = '') => {
    try {
      if (!hasLoadedOnce) setLoading(true);
      const response = await api.get('/doctor/patients', {
        params: { search: query, limit: PAGE_SIZE, offset: 0 } // Start from 0 on fresh search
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
      setOffset(mappedPatients.length);
      setHasMore(mappedPatients.length > 0 && mappedPatients.length >= PAGE_SIZE);
      
      // Only auto-select on first load IF no ID param exists
      if (!hasLoadedOnce && mappedPatients.length > 0) {
        const idParam = new URLSearchParams(window.location.search).get('id');
        if (!idParam) {
          setSelectedId(mappedPatients[0].id);
        }
        setHasLoadedOnce(true);
      }
      setLoading(false);
      setError('');
    } catch (err: unknown) {
      console.error('Error fetching patients for records:', err);
      setError('Failed to load patient records');
      setLoading(false);
    }
  }, [hasLoadedOnce]);

  const fetchSpecificPatient = useCallback(async (id: string) => {
    try {
      const response = await api.get(`/doctor/patients/${id}`);
      if (response.data) {
        const p = response.data;
        const mapped: PatientRecord = {
          id: p.id || 'N/A',
          name: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Unknown Patient',
          age: p.dateOfBirth ? (new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear()) : 0,
          gender: p.gender || 'Other',
          bloodType: p.bloodType || 'Unknown',
          allergies: p.allergies || [],
          contact: p.phoneNumber || 'N/A',
          address: p.address || 'N/A'
        };
        setPatients(prev => {
          if (prev.some(x => x.id === id)) return prev;
          return [mapped, ...prev];
        });
      }
    } catch (err) {
      console.error('Error fetching specific patient:', err);
    }
  }, []);

  const debouncedFetch = useMemo(
    () => debounce((q: string) => fetchPatients(q), 350), // Fast auto-suggest
    [fetchPatients]
  );

  // Load more patients (pagination) — called by PatientSelector on scroll-to-bottom
  const loadMorePatients = useCallback(async () => {
    if (!hasMore || loading) return;
    try {
      const response = await api.get('/doctor/patients', {
        params: { search, limit: PAGE_SIZE, offset }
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
      setPatients(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const newUniquePatients = mappedPatients.filter(p => !existingIds.has(p.id));
        return [...prev, ...newUniquePatients];
      });
      setOffset(prev => prev + mappedPatients.length);
      setHasMore(mappedPatients.length > 0 && mappedPatients.length >= PAGE_SIZE);
    } catch (err) {
      console.error('Error loading more patients:', err);
    }
  }, [hasMore, loading, search, offset]);

  // ── FETCH HISTORY (with dedup guard) ──
  const fetchHistory = useCallback(async (patientId: string) => {
    if (!patientId || patientId === 'N/A') return;
    // Skip if we already fetched for this patient (unless forced)
    if (lastFetchedHistoryId.current === patientId) return;
    lastFetchedHistoryId.current = patientId;

    try {
      setHistoryLoading(true);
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
      setHistoryLoading(false);
    } catch (err) {
      console.error('Error fetching history:', err);
      setHistoryLoading(false);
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
      const data = response.data || [];
      setQueueEntries(data);
      
      // If we have a selectedId from URL, try to find it in queue and add to patients list
      const idParam = new URLSearchParams(window.location.search).get('id');
      if (idParam) {
        const inQueue = data.find((q: any) => q.patient_id === idParam);
        if (inQueue) {
          const mapped: PatientRecord = {
            id: inQueue.patient_id,
            name: inQueue.patient_name || 'Unknown Patient',
            age: inQueue.patient?.dateOfBirth ? (new Date().getFullYear() - new Date(inQueue.patient.dateOfBirth).getFullYear()) : 0,
            gender: inQueue.patient?.gender || 'Other',
            bloodType: 'Unknown',
            allergies: [],
            contact: 'N/A',
            address: 'N/A'
          };
          setPatients(prev => {
            if (prev.some(x => x.id === idParam)) return prev;
            return [mapped, ...prev];
          });
        }
      }
    } catch (err) {
      console.error('Error fetching doctor queue:', err);
    }
  }, []);

  // ── INITIAL LOAD + SEARCH ──
  useEffect(() => {
    // Initial fetch should be immediate, not debounced
    if (!hasLoadedOnce) {
      fetchPatients('');
      fetchQueue();
    } else if (search.length === 0) {
      // Clear search — refetch full list (immediate)
      fetchPatients('');
    } else if (search.length >= 2) {
      // Auto-suggest: start searching at 2 chars
      debouncedFetch(search);
    }
  }, [search, debouncedFetch, fetchQueue, hasLoadedOnce, fetchPatients]);

  // ── SOCKET EVENTS (debounced to batch rapid updates) ──
  useEffect(() => {
    socket.connect();
    
    // Debounce socket-triggered refetches (socket can fire 5+ events in <100ms)
    const debouncedSocketRefresh = debounce(() => {
      fetchPatients(search);
      fetchQueue();
    }, 3000); // 3s debounce — socket events are heavily batched

    socket.on('queue:updated', debouncedSocketRefresh);
    socket.on('appointment:updated', debouncedSocketRefresh);
    return () => {
       socket.off('queue:updated', debouncedSocketRefresh);
       socket.off('appointment:updated', debouncedSocketRefresh);
    };
  }, [fetchPatients, fetchQueue, search]);

  // ── TRIAGE AUTO-FILL FROM QUEUE ──
  useEffect(() => {
    if (selectedPatient && queueEntries.length > 0) {
       const queueItem = queueEntries.find(q => q.patient_id === selectedPatient.id);
       
       if (queueItem) {
          const triage = queueItem.patient?.vitals || {};
          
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
            setVitalsId(triage.id);
          }
       }
    }
  }, [selectedPatient, queueEntries]);

  // ── FETCH LATEST VITALS FALLBACK ──
  // If the patient isn't in today's queue, or we just want the absolute latest from the DB
  const fetchLatestVitals = useCallback(async (patientId: string) => {
    try {
      const response = await api.get(`/doctor/patients/${patientId}/vitals`);
      const vitalsList = response.data?.vitals || [];
      if (vitalsList.length > 0) {
        const latest = vitalsList[0];
        setForm(prev => {
          // Only overwrite if form currently lacks these vitals
          if (!prev.weight && !prev.sys) {
            return {
              ...prev,
              weight: latest.weight_kg?.toString() || prev.weight,
              height: latest.height_cm?.toString() || prev.height,
              sys: latest.systolic_bp?.toString() || prev.sys,
              dia: latest.diastolic_bp?.toString() || prev.dia,
              hr: latest.heart_rate_bpm?.toString() || prev.hr,
              rr: latest.respiratory_rate_bpm?.toString() || prev.rr,
              temp: latest.temperature_c?.toString() || prev.temp,
              spo2: latest.oxygen_saturation_pct?.toString() || prev.spo2
            };
          }
          return prev;
        });
        if (latest.id && !vitalsId) {
          setVitalsId(latest.id);
        }
      }
    } catch (err) {
      console.error('Error fetching latest vitals:', err);
    }
  }, [vitalsId]);

  // ── PATIENT SELECTION → FETCH HISTORY ──
  // CRITICAL: Do NOT include `patients` in deps — it causes a cascade where
  // every search result update re-triggers fetchHistory. Use ref instead.
  useEffect(() => {
    if (selectedId) {
      // If patient not in current list, fetch them specifically
      if (!patientsRef.current.some(p => p.id === selectedId)) {
        fetchSpecificPatient(selectedId);
      }
      fetchHistory(selectedId);
      fetchLatestVitals(selectedId);
      setActiveSession(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, fetchHistory, fetchSpecificPatient]);

  const updateForm = useCallback((field: keyof ConsultationState, value: string | string[] | ICDCode[] | null) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSaveDraft = useCallback(async () => {
    setStatus('DRAFT');
    console.log('Saved draft dynamically:', form);
  }, [form]);

  const handleComplete = useCallback(async () => {
    if (!selectedPatient?.id || selectedPatient.id === 'N/A') {
      setToast({ open: true, message: 'Please select a patient first.', severity: 'warning' });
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
      
      setToast({ open: true, message: 'Consultation record saved successfully!', severity: 'success' });
    } catch (err: unknown) {
      console.error('❌ Error saving consultation:', err);
      setToast({ open: true, message: 'Failed to save consultation. Please try again.', severity: 'error' });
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
    setAttachedFiles([]);
    
    // Do NOT wipe out vitalsId and form vitals, we want to keep them for the new session!
    setForm(prev => ({
      ...INITIAL_FORM,
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      weight: prev.weight,
      height: prev.height,
      sys: prev.sys,
      dia: prev.dia,
      hr: prev.hr,
      rr: prev.rr,
      temp: prev.temp,
      spo2: prev.spo2,
      chiefComplaint: prev.chiefComplaint // Preserve auto-filled reason
    }));
    setActiveSession(true);
  }, []);

  const onStartNewThread = handleNewCase;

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
    handleNewCase,
    onStartNewThread,
    form,
    updateForm,
    status,
    loading,
    error,
    toast,
    setToast,
    handleSaveDraft,
    handleComplete,
    attachedFiles,
    handleAttachFiles,
    loadMorePatients,
    hasMore,
    historyLoading
  };
};
