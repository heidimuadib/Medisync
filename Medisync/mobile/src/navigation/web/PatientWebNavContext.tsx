import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Contact } from '../../screens/shared_chat_messages/types';

type ActiveScreen = 'home' | 'appointments' | 'messages' | 'profile' | 'chat' | 'queue' | 'payments' | 'vitals';

// Type alias for doctor contacts to maintain compatibility
type Doctor = Contact & { role: 'DOCTOR' };

interface PatientWebNavContextValue {
  activeScreen: ActiveScreen;
  setActiveScreen: (s: ActiveScreen) => void;
  selectedDoctor: Doctor | null;
  setSelectedDoctor: (d: Doctor | null) => void;
}

const PatientWebNavContext = createContext<PatientWebNavContextValue | undefined>(undefined);

export function PatientWebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  return (
    <PatientWebNavContext.Provider value={{ activeScreen, setActiveScreen, selectedDoctor, setSelectedDoctor }}>
      {children}
    </PatientWebNavContext.Provider>
  );
}

export function usePatientWebNav(): PatientWebNavContextValue {
  const ctx = useContext(PatientWebNavContext);
  if (!ctx) throw new Error('usePatientWebNav must be used within PatientWebNavProvider');
  return ctx;
}


