import { useCallback, useMemo, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';
import { useSocket } from '../../../context/SocketContext';

export interface AdminPatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  middleName?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  profilePictureUrl?: string;
  relationshipToUser?: string;
  userId?: string;
  primaryPatient?: {
    firstName: string;
    lastName: string;
    email: string | null;
    phoneNumber?: string;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  userCreatedAt?: string;
  isActive?: boolean;
  profileCompleted?: boolean;
  fullName: string;
}

export interface MedicalRecord {
  record_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  vitals_id?: string;
  visit_date: string;
  visit_time?: string;
  chief_complaint?: string;
  // SOAP
  subjective?: string;
  objective?: string;
  assessment?: string;
  // Plan
  plan_diagnostics?: string;
  plan_medications?: string;
  plan_instructions?: string;
  plan_notes?: string;
  // Others
  diagnosis?: string;
  diagnosis_icd_codes?: (string | any)[]; 
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  attachment_urls?: string[];
  laboratory_results_urls?: string[];
  follow_up_date?: string;
  follow_up_appointment_id?: string;
  created_at: string;
  updated_at: string;
  // Case / Problem Thread fields
  case_id?: string;
  case_title?: string;
  case_status?: string;
  case_created_at?: string;
  total_visits?: number;
  // Vitals joined fields
  weight_kg?: number;
  height_cm?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  temperature_c?: number;
  heart_rate_bpm?: number;
  respiratory_rate_bpm?: number;
  oxygen_saturation_pct?: number;
  vitals_notes?: string;
  // Joined fields
  doctor_first_name?: string;
  doctor_middle_name?: string;
  doctor_last_name?: string;
  // Patient fields for global view
  patient_first_name?: string;
  patient_last_name?: string;
  patient_gender?: string;
  patient_dob?: string;
}

export interface MedicalRecordSummary {
  recordsToday: number;
  totalRecords: number;
  uniquePatients: number;
  updatedToday: number;
}

export interface MedicalVitals {
  weight_kg?: number;
  height_cm?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  temperature_c?: number;
  heart_rate_bpm?: number;
  respiratory_rate_bpm?: number;
  oxygen_saturation_pct?: number;
  notes?: string;
}

export interface CreateRecordData {
  doctor_id?: string;
  appointment_id?: string;
  visit_date?: string;
  visit_time?: string;
  chief_complaint?: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan_diagnostics?: string;
  plan_medications?: string;
  plan_instructions?: string;
  plan_notes?: string;
  diagnosis?: string;
  diagnosis_icd_codes?: string[];
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  vitals?: MedicalVitals;
  follow_up_date?: string;
  attachments?: File[];
}

export interface UpdateRecordData extends Partial<CreateRecordData> {
  record_id?: string;
}


export type SortOrder = 'asc' | 'desc';

export function useAdminMedicalRecords() {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [recordSearchTerm, setRecordSearchTerm] = useState('');
  const [recordSortOrder, setRecordSortOrder] = useState<SortOrder>('desc');

  // Filters for Superadmin Audit
  const [auditDoctorId, setAuditDoctorId] = useState<string>('ALL');
  const [auditDateFrom, setAuditDateFrom] = useState<string | null>(null);
  const [auditDateTo, setAuditDateTo] = useState<string | null>(null);
  const [auditPage, setAuditPage] = useState(1);

  // Listen for real-time Audit updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleRecordUpdate = () => {
      console.log('[AuditRecords] Received update, refetching...');
      queryClient.invalidateQueries({ queryKey: ['amr-all-records'] });
      queryClient.invalidateQueries({ queryKey: ['amr-summary'] });
      if (selectedPatientId) {
        queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
      }
    };

    socket.on('medical_record:created', handleRecordUpdate);
    socket.on('medical_record:updated', handleRecordUpdate);

    return () => {
      socket.off('medical_record:created', handleRecordUpdate);
      socket.off('medical_record:updated', handleRecordUpdate);
    };
  }, [socket, isConnected, queryClient, selectedPatientId]);

  // Patients list
  const { data: patients = [], isLoading: loadingPatients, error: patientsError } = useQuery({
    queryKey: ['amr-patients'],
    queryFn: async () => {
      const { data } = await api.get('/admin/patients');
      return data.patients as AdminPatientSummary[];
    },
  });

  // Enrich dependents with primary guardian info if missing (by userId/email)
  const enrichedPatients = useMemo(() => {
    if (!patients || patients.length === 0) return patients;

    const selfByUserId = new Map<string, AdminPatientSummary>();
    const selfByEmail = new Map<string, AdminPatientSummary>();

    for (const p of patients) {
      if (p.relationshipToUser === 'SELF') {
        if (p.userId) selfByUserId.set(String(p.userId), p);
        if (p.email) selfByEmail.set(String(p.email).toLowerCase(), p);
      }
    }

    return patients.map((p) => {
      if (p.relationshipToUser && p.relationshipToUser !== 'SELF') {
        const hasPrimary = Boolean(p.primaryPatient?.firstName || p.primaryPatient?.lastName || p.primaryPatient?.email);
        if (!hasPrimary) {
          let primary: AdminPatientSummary | undefined;
          if (p.userId && selfByUserId.has(String(p.userId))) {
            primary = selfByUserId.get(String(p.userId));
          } else if (p.email && selfByEmail.has(String(p.email).toLowerCase())) {
            primary = selfByEmail.get(String(p.email).toLowerCase());
          }
          if (primary) {
            return {
              ...p,
              primaryPatient: {
                firstName: primary.firstName,
                lastName: primary.lastName,
                email: primary.email,
                phoneNumber: primary.phoneNumber,
                address: primary.address,
                dateOfBirth: primary.dateOfBirth,
                gender: primary.gender,
              },
            } as AdminPatientSummary;
          }
        }
      }
      return p;
    });
  }, [patients]);

  // Records for selected patient
  const { data: rawRecords = [], isLoading: loadingRecords, error: recordsError } = useQuery({
    queryKey: ['amr-records', selectedPatientId],
    enabled: !!selectedPatientId,
    queryFn: async () => {
      const { data } = await api.get(`/admin/medical-records/patients/${selectedPatientId}/records`);
      return data.records as MedicalRecord[];
    },
  });

  // Global Records for Superadmin Audit
  const { data: allRecordsData, isLoading: loadingAllRecords, error: allRecordsError } = useQuery({
    queryKey: ['amr-all-records', auditDoctorId, auditDateFrom, auditDateTo, recordSearchTerm, auditPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (auditDoctorId && auditDoctorId !== 'ALL') params.append('doctorId', auditDoctorId);
      if (auditDateFrom && auditDateFrom.trim() !== '') params.append('dateFrom', auditDateFrom);
      if (auditDateTo && auditDateTo.trim() !== '') params.append('dateTo', auditDateTo);
      if (recordSearchTerm && recordSearchTerm.trim() !== '') params.append('search', recordSearchTerm);
      params.append('page', String(auditPage));
      params.append('limit', '50');

      const { data } = await api.get(`/admin/medical-records?${params.toString()}`);
      return data as { records: MedicalRecord[], pagination: any };
    },
  });

  // Summary statistics for Audit Cards
  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['amr-summary'],
    queryFn: async () => {
      const { data } = await api.get('/admin/dashboard/stats');
      return {
        recordsToday: data.todayMedicalRecords || 0,
        totalRecords: data.totalMedicalRecords || 0,
        uniquePatients: data.totalPatients || 0, 
        updatedToday: data.todayMedicalRecords || 0 
      } as MedicalRecordSummary;
    }
  });

  // Mutations
  const createRecordMutation = useMutation({
    mutationFn: async (payload: { patientId: string; data: CreateRecordData }) => {
      const formData = new FormData();
      Object.entries(payload.data).forEach(([key, value]) => {
        if (key === 'attachments' && Array.isArray(value)) {
          value.forEach((file: File) => formData.append('attachments', file));
        } else if (key === 'vitals' || key === 'diagnosis_icd_codes') {
          formData.append(key, JSON.stringify(value));
        } else if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });
      
      const { data } = await api.post(`/admin/medical-records/patients/${payload.patientId}/records`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data as MedicalRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
      queryClient.invalidateQueries({ queryKey: ['amr-all-records'] });
      queryClient.invalidateQueries({ queryKey: ['amr-summary'] });
      setIsFormOpen(false);
      setEditingRecord(null);
    }
  });

  const updateRecordMutation = useMutation({
    mutationFn: async (payload: { patientId: string; recordId: string; data: UpdateRecordData }) => {
      const formData = new FormData();
      Object.entries(payload.data).forEach(([key, value]) => {
        if (key === 'attachments' && Array.isArray(value)) {
          value.forEach((file: File) => formData.append('attachments', file));
        } else if (key === 'vitals' || key === 'diagnosis_icd_codes') {
          formData.append(key, JSON.stringify(value));
        } else if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });

      const { data } = await api.put(`/admin/medical-records/patients/${payload.patientId}/records/${payload.recordId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data as MedicalRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
      queryClient.invalidateQueries({ queryKey: ['amr-all-records'] });
      queryClient.invalidateQueries({ queryKey: ['amr-summary'] });
      setIsFormOpen(false);
      setEditingRecord(null);
    }
  });

  const deleteRecordMutation = useMutation({
    mutationFn: async (payload: { patientId: string; recordId: string }) => {
      await api.delete(`/admin/medical-records/patients/${payload.patientId}/records/${payload.recordId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
      queryClient.invalidateQueries({ queryKey: ['amr-all-records'] });
      queryClient.invalidateQueries({ queryKey: ['amr-summary'] });
    }
  });

  // Handlers
  const handleSelectPatient = useCallback((patientId: string) => {
    setSelectedPatientId(patientId);
    setRecordSearchTerm('');
    setRecordSortOrder('desc');
  }, []);

  const handleOpenCreate = useCallback(() => {
    setEditingRecord(null);
    setIsFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((record: MedicalRecord) => {
    setEditingRecord(record);
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false);
    setEditingRecord(null);
  }, []);

  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm) return enrichedPatients;
    const term = patientSearchTerm.toLowerCase();
    return enrichedPatients.filter(p => (
      p.firstName.toLowerCase().includes(term) ||
      p.lastName.toLowerCase().includes(term) ||
      (p.email?.toLowerCase().includes(term) ?? false) ||
      (p.fullName.toLowerCase().includes(term))
    ));
  }, [enrichedPatients, patientSearchTerm]);

  const selectedPatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return enrichedPatients.find(p => p.id === selectedPatientId) ?? null;
  }, [enrichedPatients, selectedPatientId]);

  const sortedRecords = useMemo(() => {
    const recordsClone = [...rawRecords];
    return recordsClone.sort((a, b) => {
      const aTime = new Date(a.updated_at || a.created_at).getTime();
      const bTime = new Date(b.updated_at || b.created_at).getTime();
      return recordSortOrder === 'desc' ? bTime - aTime : aTime - bTime;
    });
  }, [rawRecords, recordSortOrder]);

  const filteredRecords = useMemo(() => {
    if (!recordSearchTerm.trim()) return sortedRecords;
    const term = recordSearchTerm.toLowerCase();
    const dateTokens = (value?: string | null) => {
      if (!value) return [] as string[];
      const d = new Date(value);
      if (isNaN(d.getTime())) return [] as string[];
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const m = String(d.getMonth() + 1);
      const dd = String(d.getDate()).padStart(2, '0');
      const d1 = String(d.getDate());
      const yyyy = d.getFullYear();
      const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d);
      const longMonth = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(d);
      return [
        `${mm}/${dd}/${yyyy}`,
        `${m}/${d1}/${yyyy}`,
        `${shortMonth} ${d1}, ${yyyy}`,
        `${shortMonth} ${d1} ${yyyy}`,
        `${longMonth} ${d1}, ${yyyy}`,
        `${longMonth} ${d1} ${yyyy}`,
        `${yyyy}-${mm}-${dd}`,
      ].map((s) => s.toLowerCase());
    };
    return sortedRecords.filter(record => {
      const tokens = [
        record.chief_complaint,
        record.diagnosis,
        record.treatment_prescription,
        record.lab_requests,
        record.notes,
        record.visit_date,
        record.created_at,
        record.updated_at,
      ].map((x) => (x == null ? '' : String(x)));

      dateTokens(record.visit_date).forEach((s) => tokens.push(s));
      dateTokens(record.created_at).forEach((s) => tokens.push(s));
      dateTokens(record.updated_at).forEach((s) => tokens.push(s));

      return tokens.join(' ').toLowerCase().includes(term);
    });
  }, [sortedRecords, recordSearchTerm]);

  const handlePatientSearch = useCallback((term: string) => {
    setPatientSearchTerm(term);
  }, []);

  const handleRecordSearch = useCallback((term: string) => {
    setRecordSearchTerm(term);
  }, []);

  const handleRecordSortChange = useCallback((order: SortOrder) => {
    setRecordSortOrder(order);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedPatientId(null);
    setRecordSearchTerm('');
    setRecordSortOrder('desc');
  }, []);

  return {
    // data
    patients: filteredPatients,
    loadingPatients,
    patientsError,
    rawRecords,
    records: filteredRecords,
    loadingRecords,
    recordsError,
    selectedPatientId,
    selectedPatient,

    // ui state
    isFormOpen,
    editingRecord,
    patientSearchTerm,
    recordSearchTerm,
    recordSortOrder,

    // mutations
    createRecordMutation,
    updateRecordMutation,
    deleteRecordMutation,

    // handlers
    setPatientSearchTerm: handlePatientSearch,
    handleSelectPatient,
    handleClearSelection,
    handleRecordSearch,
    handleRecordSortChange,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,

    // Audit state & handlers
    allRecords: allRecordsData?.records || [],
    pagination: allRecordsData?.pagination,
    loadingAllRecords,
    allRecordsError,
    summary,
    loadingSummary,
    auditDoctorId,
    setAuditDoctorId,
    auditDateFrom,
    setAuditDateFrom,
    auditDateTo,
    setAuditDateTo,
    auditPage,
    setAuditPage,
    fetchCaseHistory: async (caseId: string) => {
      const response = await api.get(`/admin/medical-cases/${caseId}/history`);
      return response.data as MedicalRecord[];
    }
  };
}
