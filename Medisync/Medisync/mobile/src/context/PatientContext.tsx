import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import patientService from '../services/patientService';
import type { Patient, CreatePatientData, UpdatePatientData } from '../services/patientService';
import { useAuth } from './AuthContext';

interface PatientContextType {
  // State
  patients: Patient[];
  selectedPatient: Patient | null;
  loading: boolean;
  error: string | null;

  // Actions
  loadPatients: () => Promise<void>;
  setSelectedPatient: (patient: Patient | null) => void;
  addPatient: (patientData: CreatePatientData) => Promise<Patient>;
  updatePatient: (patientId: string, updateData: UpdatePatientData) => Promise<Patient>;
  deletePatient: (patientId: string) => Promise<void>;
  checkProfileCompletion: (patientId: string) => Promise<boolean>;
  completeProfile: (patientId: string, profileData: any) => Promise<Patient>;
  
  // Helpers
  getPrimaryPatient: () => Patient | null;
  getDependentPatients: () => Patient[];
  hasMultiplePatients: () => boolean;
}

const PatientContext = createContext<PatientContextType | undefined>(undefined);

interface PatientProviderProps {
  children: ReactNode;
}

export const PatientProvider: React.FC<PatientProviderProps> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load patients when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      loadPatients();
    } else {
      // Clear state when not authenticated
      setPatients([]);
      setSelectedPatient(null);
    }
  }, [isAuthenticated, user?.id]);

  // Auto-select primary patient when patients are loaded
  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      const primaryPatient = patients.find(p => p.relationship_to_user === 'SELF');
      if (primaryPatient) {
        setSelectedPatient(primaryPatient);
      }
    }
  }, [patients, selectedPatient]);

  const loadPatients = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedPatients = await patientService.getMyPatients();
      setPatients(fetchedPatients);
    } catch (err: any) {
      console.error('Error loading patients:', err);
      setError(err.message || 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const addPatient = async (patientData: CreatePatientData): Promise<Patient> => {
    try {
      setLoading(true);
      setError(null);
      const newPatient = await patientService.createDependentPatient(patientData);
      setPatients(prev => [...prev, newPatient]);
      return newPatient;
    } catch (err: any) {
      console.error('Error adding patient:', err);
      setError(err.message || 'Failed to add patient');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updatePatient = async (patientId: string, updateData: UpdatePatientData): Promise<Patient> => {
    try {
      setLoading(true);
      setError(null);
      const updatedPatient = await patientService.updatePatient(patientId, updateData);
      setPatients(prev => prev.map(p => p.id === patientId ? updatedPatient : p));
      
      // Update selected patient if it's the one being updated
      if (selectedPatient?.id === patientId) {
        setSelectedPatient(updatedPatient);
      }
      
      return updatedPatient;
    } catch (err: any) {
      console.error('Error updating patient:', err);
      setError(err.message || 'Failed to update patient');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deletePatient = async (patientId: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      await patientService.deletePatient(patientId);
      setPatients(prev => prev.filter(p => p.id !== patientId));
      
      // Clear selected patient if it's the one being deleted
      if (selectedPatient?.id === patientId) {
        const remainingPatients = patients.filter(p => p.id !== patientId);
        const primaryPatient = remainingPatients.find(p => p.relationship_to_user === 'SELF');
        setSelectedPatient(primaryPatient || null);
      }
    } catch (err: any) {
      console.error('Error deleting patient:', err);
      setError(err.message || 'Failed to delete patient');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const checkProfileCompletion = async (patientId: string): Promise<boolean> => {
    try {
      const result = await patientService.checkProfileCompletion(patientId);
      return result.profile_completed;
    } catch (err: any) {
      console.error('Error checking profile completion:', err);
      return false;
    }
  };

  const completeProfile = async (patientId: string, profileData: any): Promise<Patient> => {
    try {
      setLoading(true);
      setError(null);
      const completedPatient = await patientService.completeProfile(patientId, profileData);
      
      // Update patients list
      setPatients(prev => prev.map(p => p.id === patientId ? completedPatient : p));
      
      // Update selected patient if it's the one being completed
      if (selectedPatient?.id === patientId) {
        setSelectedPatient(completedPatient);
      }
      
      return completedPatient;
    } catch (err: any) {
      console.error('Error completing profile:', err);
      setError(err.message || 'Failed to complete profile');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const getPrimaryPatient = (): Patient | null => {
    return patients.find(p => p.relationship_to_user === 'SELF') || null;
  };

  const getDependentPatients = (): Patient[] => {
    return patients.filter(p => p.relationship_to_user !== 'SELF');
  };

  const hasMultiplePatients = (): boolean => {
    return patients.length > 1;
  };

  const value: PatientContextType = {
    // State
    patients,
    selectedPatient,
    loading,
    error,

    // Actions
    loadPatients,
    setSelectedPatient,
    addPatient,
    updatePatient,
    deletePatient,
    checkProfileCompletion,
    completeProfile,

    // Helpers
    getPrimaryPatient,
    getDependentPatients,
    hasMultiplePatients,
  };

  return (
    <PatientContext.Provider value={value}>
      {children}
    </PatientContext.Provider>
  );
};

export const usePatient = (): PatientContextType => {
  const context = useContext(PatientContext);
  if (context === undefined) {
    throw new Error('usePatient must be used within a PatientProvider');
  }
  return context;
};
