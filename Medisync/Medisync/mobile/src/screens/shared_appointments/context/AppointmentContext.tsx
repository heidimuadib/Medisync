import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { PatientAppointment } from '../types/appointment.types';

type ContextAppointment = PatientAppointment & { _isOptimistic?: boolean; _timestamp?: number };

interface AppointmentContextType {
  appointments: ContextAppointment[];
  addAppointment: (appointment: PatientAppointment) => void;
  updateAppointment: (id: string, updates: Partial<PatientAppointment>) => void;
  removeAppointment: (id: string) => void;
  replaceAppointment: (oldId: string, newAppointment: PatientAppointment) => void;
  clearAppointments: () => void;
  clearStaleAppointments: (maxAgeMs?: number) => void;
  refreshAppointments: () => void;
  setRefreshCallback: (callback: () => void) => void;
}

const AppointmentContext = createContext<AppointmentContextType | undefined>(undefined);

export const AppointmentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [appointments, setAppointments] = useState<ContextAppointment[]>([]);
  const [refreshCallback, setRefreshCallbackState] = useState<(() => void) | null>(null);

  const addAppointment = useCallback((appointment: PatientAppointment) => {
    setAppointments(prev => {
      // Check if appointment already exists (avoid duplicates)
      const exists = prev.some(apt => apt.id === appointment.id);
      if (exists) return prev;
      
      // Add to beginning of list (most recent first) with metadata
      return [{ ...appointment, _isOptimistic: true, _timestamp: Date.now() }, ...prev];
    });
  }, []);

  const clearAppointments = useCallback(() => {
    setAppointments([]);
  }, []);

  const clearStaleAppointments = useCallback((maxAgeMs = 10000) => {
    const now = Date.now();
    setAppointments(prev => prev.filter(apt => {
      if (!apt._isOptimistic) return true;
      if (!apt._timestamp) return false;
      return (now - apt._timestamp) < maxAgeMs;
    }));
  }, []);

  const updateAppointment = useCallback((id: string, updates: Partial<PatientAppointment>) => {
    setAppointments(prev => {
      // 1. Check if ID already exists (standard update)
      const existingById = prev.find(apt => apt.id === id);
      if (existingById) {
        return prev.map(apt => 
          apt.id === id ? { ...apt, ...updates, _isOptimistic: true, _timestamp: Date.now() } : apt
        );
      }

      // 2. SMART DEDUPLICATION: Check if we have an optimistic appointment for same doctor/date
      // This catches the case where a socket event arrives with a real ID before 
      // the local API call has finished replacing the temp ID.
      const existingOptimistic = prev.find(apt => 
        apt._isOptimistic && 
        apt.doctor?.id && updates.doctor?.id &&
        apt.doctor.id === updates.doctor.id && 
        apt.appointmentDate === updates.appointmentDate
      );

      if (existingOptimistic) {
        console.log('🔄 Context: Merging new status/ID into existing optimistic appointment', id);
        return prev.map(apt => 
          apt.id === existingOptimistic.id 
            ? { ...apt, ...updates, id, _isOptimistic: true, _timestamp: Date.now() } 
            : apt
        );
      }

      // 3. Fallback: Add as new if it's not a known or optimistic entry
      return [...prev, { id, ...updates, _isOptimistic: true, _timestamp: Date.now() } as ContextAppointment];
    });
  }, []);

  const removeAppointment = useCallback((id: string) => {
    setAppointments(prev => prev.filter(apt => apt.id !== id));
  }, []);

  const replaceAppointment = useCallback((oldId: string, newAppointment: PatientAppointment) => {
    setAppointments(prev => {
      const oldExists = prev.some(apt => apt.id === oldId);
      const newExists = prev.some(apt => apt.id === newAppointment.id);

      if (oldExists) {
        // Normal replacement of the temp ID
        return prev.map(apt => 
          apt.id === oldId ? { ...newAppointment, _isOptimistic: true, _timestamp: Date.now() } : apt
        );
      } else if (newExists) {
        // If oldID is gone (maybe socket already updated it) but newID is there, just update that
        return prev.map(apt => 
          apt.id === newAppointment.id ? { ...newAppointment, _isOptimistic: true, _timestamp: Date.now() } : apt
        );
      } else {
        // Fallback: If neither exists, just add it (this shouldn't really happen but is safe)
        return [{ ...newAppointment, _isOptimistic: true, _timestamp: Date.now() }, ...prev];
      }
    });
  }, []);

  const refreshAppointments = useCallback(() => {
    // Call the refresh callback if it exists
    if (refreshCallback) {
      try {
        refreshCallback();
      } catch (error) {
        console.error('CONTEXT refreshCallback failed:', error);
      }
    }
  }, [refreshCallback]);

  const setRefreshCallback = useCallback((callback: () => void) => {
    setRefreshCallbackState(() => callback);
  }, []);

  return (
    <AppointmentContext.Provider
      value={{
        appointments,
        addAppointment,
        updateAppointment,
        removeAppointment,
        replaceAppointment,
        clearAppointments,
        clearStaleAppointments,
        refreshAppointments,
        setRefreshCallback,
      }}
    >
      {children}
    </AppointmentContext.Provider>
  );
};

export const useAppointmentContext = () => {
  const context = useContext(AppointmentContext);
  if (context === undefined) {
    throw new Error('useAppointmentContext must be used within an AppointmentProvider');
  }
  return context;
};
