import React, { createContext, useContext, useState, ReactNode } from 'react';

type DoctorActiveScreen = 'dashboard' | 'queue' | 'appointments' | 'patients' | 'messages' | 'profile';

interface DoctorWebNavContextValue {
  activeScreen: DoctorActiveScreen;
  setActiveScreen: (s: DoctorActiveScreen) => void;
}

const DoctorWebNavContext = createContext<DoctorWebNavContextValue | undefined>(undefined);

export function DoctorWebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<DoctorActiveScreen>('dashboard');

  return (
    <DoctorWebNavContext.Provider value={{ activeScreen, setActiveScreen }}>
      {children}
    </DoctorWebNavContext.Provider>
  );
}

export function useDoctorWebNav(): DoctorWebNavContextValue {
  const ctx = useContext(DoctorWebNavContext);
  if (!ctx) throw new Error('useDoctorWebNav must be used within DoctorWebNavProvider');
  return ctx;
}


