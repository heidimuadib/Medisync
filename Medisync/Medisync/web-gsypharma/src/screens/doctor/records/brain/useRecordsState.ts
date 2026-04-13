import { useState, useEffect, useMemo } from 'react';
import api from '../../../../api';
import socket from '../../../../socket';
import { type PatientRecord, type PastVisit, type ConsultationState, type ConsultationStatus } from './recordsTypes';

// Simple debounce utility
function debounce(fn: Function, delay: number) {
  let timeoutId: any;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export const useRecordsState = () => {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [queueEntries, setQueueEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ConsultationState>({
    visitDate: new Date().toISOString().split('T')[0],
    visitTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
    chiefComplaint: '',
    weight: '',
    height: '',
    bmi: '',
    sys: '',
    dia: '',
    hr: '',
    rr: '',
    temp: '',
    spo2: '',
    subjective: '',
    objective: '',
    diagnosisICD: [],
    assessmentNotes: '',
    planDiagnostics: '',
    planMedications: '',
    planInstructions: '',
    followUpDate: ''
  });
  const [status, setStatus] = useState<ConsultationStatus>('IN_PROGRESS');
  const [history, setHistory] = useState<MedicalCase[]>([]);
  const [activeSession, setActiveSession] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);

  const selectedPatient = useMemo(() => 
    patients.find(p => p.id === selectedId) || null
  , [patients, selectedId]);

  const debouncedFetch = useMemo(
    () => debounce((q: string) => fetchPatients(q), 500),
    []
  );

  const fetchPatients = async (query: string = '') => {
    try {
      if (patients.length === 0) setLoading(true);
      const response = await api.get('/doctor/patients', {
        params: { search: query, limit: 100 }
      });
      
      const rawPatients = response.data?.patients || [];
      const mappedPatients: PatientRecord[] = rawPatients.map((p: any) => ({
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
      
      if (mappedPatients.length > 0 && !selectedId) {
        setSelectedId(mappedPatients[0].id);
      }
      setLoading(false);
      setError('');
    } catch (err: any) {
      console.error('Error fetching patients for records:', err);
      setError('Failed to load patient records');
      setLoading(false);
    }
  };

  const fetchHistory = async (patientId: string) => {
    if (!patientId || patientId === 'N/A') return;
    try {
      const response = await api.get(`/doctor/patients/${patientId}/medical-records`);
      const records = response.data?.records || [];
      const casesMap: Record<string, MedicalCase> = {};
      records.forEach((r: any) => {
        const cId = r.case_id || 'unassigned';
        const visit: PastVisit = {
          id: r.record_id,
          caseId: cId,
          date: r.visit_date,
          diagnosis: r.diagnosis || 'No Diagnosis',
          doctor: `Dr. ${r.doctor_last_name}`,
          clinic: r.doctor_specialization || 'Clinical Clinic',
          notes: r.chief_complaint || r.assessment || '',
          soap: { s: r.subjective || '', o: r.objective || '', a: r.assessment || '', p: r.plan_notes || '' },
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
  };

  const fetchQueue = async () => {
    try {
      const response = await api.get('/doctor/queue');
      setQueueEntries(response.data || []);
    } catch (err) {
      console.error('Error fetching doctor queue:', err);
    }
  };

  useEffect(() => {
    if (search.length === 0 || search.length >= 3) {
      debouncedFetch(search);
    }
    fetchQueue();
  }, [search, debouncedFetch]);

  useEffect(() => {
    socket.connect();
    const handleUpdate = () => {
      fetchPatients(search);
      fetchQueue();
    };
    socket.on('queue:updated', handleUpdate);
    socket.on('appointment:updated', handleUpdate);
    return () => {
       socket.off('queue:updated', handleUpdate);
       socket.off('appointment:updated', handleUpdate);
    };
  }, [search]);

  useEffect(() => {
    if (selectedPatient && queueEntries.length > 0) {
       // Find if this patient is currently in the queue
       const queueItem = queueEntries.find(q => q.patient_id === selectedPatient.id);
       
       if (queueItem) {
          console.log('📍 Found matching queue entry with triage data:', queueItem);
          const triage = queueItem.patient?.vitals || {};
          
          setForm(prev => ({
            ...prev,
            chiefComplaint: queueItem.reason_for_visit || prev.chiefComplaint,
            // Dynamic Triage Vitals from Staff/Nurse
            weight: triage.weight?.toString() || prev.weight,
            height: triage.height?.toString() || prev.height,
            sys: triage.sys?.toString() || prev.sys,
            dia: triage.dia?.toString() || prev.dia,
            hr: triage.hr?.toString() || prev.hr,
            rr: triage.rr?.toString() || prev.rr,
            temp: triage.temp?.toString() || prev.temp,
            spo2: triage.spo2?.toString() || prev.spo2
          }));
       }
    }
  }, [selectedPatient, queueEntries]);

  useEffect(() => {
    if (selectedId) {
      fetchHistory(selectedId);
      setActiveSession(false);
    }
  }, [selectedId]);

  const updateForm = (field: keyof ConsultationState, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveDraft = async () => {
    setStatus('DRAFT');
    console.log('Saved draft dynamically:', form);
  };

  const handleComplete = async () => {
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
      if (activeCaseId) formData.append('parent_record_id', activeCaseId);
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
      formData.append('follow_up_date', form.followUpDate || '');
      formData.append('status', 'COMPLETED');

      // Append files
      attachedFiles.forEach(file => {
        formData.append('files', file);
      });

      console.log('🚀 Sending dynamic clinical FormData:', formData);

      const response = await api.post(`/doctor/patients/${selectedPatient.id}/medical-records`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      console.log('✅ Consultation completed successfully:', response.data);
      setStatus('COMPLETED');
      setLoading(false);
      fetchHistory(selectedPatient.id);
      setActiveSession(false);
      setAttachedFiles([]); // Clear files after success
      
      alert('Consultation record saved successfully!');
    } catch (err: any) {
      console.error('❌ Error saving consultation:', err);
      setError('Failed to save consultation. Please try again.');
      setLoading(false);
    }
  };

  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

  const handleAttachFiles = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    setAttachedFiles(prev => [...prev, ...newFiles]);
  };

  const handleResumeCase = (medCase: MedicalCase) => {
    setActiveCaseId(medCase.caseId);
    setAttachedFiles([]);
    const lastVisit = medCase.visits[0];
    setForm({
      caseId: medCase.caseId,
      caseTitle: medCase.title,
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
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
  };

  const handleNewCase = () => {
    setActiveCaseId(null);
    setAttachedFiles([]);
    setForm({
      caseId: null,
      caseTitle: '',
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      chiefComplaint: '',
      weight: '',
      height: '',
      bmi: '',
      sys: '',
      dia: '',
      hr: '',
      rr: '',
      temp: '',
      spo2: '',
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
  };

  return {
    patients,
    selectedId,
    setSelectedId,
    search,
    setSearch,
    patient: selectedPatient || { id: 'N/A', name: 'No Patient Selected', age: 0, gender: 'Other', bloodType: '', allergies: [], contact: '', address: '' },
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
