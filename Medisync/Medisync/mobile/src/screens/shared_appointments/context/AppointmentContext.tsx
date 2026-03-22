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
      const exists = prev.some(apt => apt.id === id);
      if (exists) {
        return prev.map(apt => 
          apt.id === id ? { ...apt, ...updates, _isOptimistic: true, _timestamp: Date.now() } : apt
        );
      }
      // If NOT in context yet, add it as an override entry
      // It will be merged with server data in the hooks
      return [...prev, { id, ...updates, _isOptimistic: true, _timestamp: Date.now() } as ContextAppointment];
    });
  }, []);

  const removeAppointment = useCallback((id: string) => {
    setAppointments(prev => prev.filter(apt => apt.id !== id));
  }, []);

  const replaceAppointment = useCallback((oldId: string, newAppointment: PatientAppointment) => {
    setAppointments(prev => prev.map(apt => 
      apt.id === oldId ? { ...newAppointment, _isOptimistic: true, _timestamp: Date.now() } : apt
    ));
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
