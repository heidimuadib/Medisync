import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { PatientAppointment } from '../types/appointment.types';

interface AppointmentContextType {
  appointments: PatientAppointment[];
  addAppointment: (appointment: PatientAppointment) => void;
  updateAppointment: (id: string, updates: Partial<PatientAppointment>) => void;
  removeAppointment: (id: string) => void;
  clearAppointments: () => void;
  refreshAppointments: () => void;
  setRefreshCallback: (callback: () => void) => void;
}

const AppointmentContext = createContext<AppointmentContextType | undefined>(undefined);

export const AppointmentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [refreshCallback, setRefreshCallbackState] = useState<(() => void) | null>(null);

  const addAppointment = useCallback((appointment: PatientAppointment) => {
    setAppointments(prev => {
      // Check if appointment already exists (avoid duplicates)
      const exists = prev.some(apt => apt.id === appointment.id);
      if (exists) return prev;
      
      // Add to beginning of list (most recent first)
      return [appointment, ...prev];
    });
  }, []);

  const clearAppointments = useCallback(() => {
    setAppointments([]);
  }, []);

  const updateAppointment = useCallback((id: string, updates: Partial<PatientAppointment>) => {
    setAppointments(prev => 
      prev.map(apt => 
        apt.id === id ? { ...apt, ...updates } : apt
      )
    );
  }, []);

  const removeAppointment = useCallback((id: string) => {
    setAppointments(prev => prev.filter(apt => apt.id !== id));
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
        clearAppointments,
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
