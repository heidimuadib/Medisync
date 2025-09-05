import { useCallback, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';

export interface AdminPatientSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface MedicalRecord {
  id: string;
  patient_id: string;
  title: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateRecordData {
  title: string;
  description?: string;
}

export interface UpdateRecordData {
  title?: string;
  description?: string;
}

export function useAdminMedicalRecords() {
  const queryClient = useQueryClient();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Patients list
  const { data: patients = [], isLoading: loadingPatients, error: patientsError } = useQuery({
    queryKey: ['amr-patients'],
    queryFn: async () => {
      const { data } = await api.get('/admin/users', { params: { role: 'PATIENT' } });
      return data as AdminPatientSummary[];
    },
  });

  // Records for selected patient
  const { data: records = [], isLoading: loadingRecords, error: recordsError } = useQuery({
    queryKey: ['amr-records', selectedPatientId],
    enabled: !!selectedPatientId,
    queryFn: async () => {
      const { data } = await api.get(`/admin/medical-records/patients/${selectedPatientId}/records`);
      return data as MedicalRecord[];
    },
  });

  // Mutations
  const createRecordMutation = useMutation({
    mutationFn: async (payload: { patientId: string; data: CreateRecordData }) => {
      const { data } = await api.post(`/admin/medical-records/patients/${payload.patientId}/records`, payload.data);
      return data as MedicalRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
      setIsFormOpen(false);
      setEditingRecord(null);
    }
  });

  const updateRecordMutation = useMutation({
    mutationFn: async (payload: { patientId: string; recordId: string; data: UpdateRecordData }) => {
      const { data } = await api.put(`/admin/medical-records/patients/${payload.patientId}/records/${payload.recordId}`, payload.data);
      return data as MedicalRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amr-records', selectedPatientId] });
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
    }
  });

  // Handlers
  const handleSelectPatient = useCallback((patientId: string) => {
    setSelectedPatientId(patientId);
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
    if (!searchTerm) return patients;
    const term = searchTerm.toLowerCase();
    return patients.filter(p => (
      p.first_name.toLowerCase().includes(term) ||
      p.last_name.toLowerCase().includes(term) ||
      p.email.toLowerCase().includes(term)
    ));
  }, [patients, searchTerm]);

  return {
    // data
    patients: filteredPatients,
    loadingPatients,
    patientsError,
    records,
    loadingRecords,
    recordsError,
    selectedPatientId,

    // ui state
    isFormOpen,
    editingRecord,
    searchTerm,

    // mutations
    createRecordMutation,
    updateRecordMutation,
    deleteRecordMutation,

    // handlers
    setSearchTerm,
    handleSelectPatient,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
  };
}



