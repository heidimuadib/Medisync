import React, { createContext, useContext, useState, ReactNode } from 'react';

type DoctorActiveScreen = 'dashboard' | 'queue' | 'appointments' | 'patients' | 'messages' | 'profile' | 'call';

interface CallParams {
  targetId: string;
  targetName: string;
  offer?: any;
}

interface DoctorWebNavContextValue {
  activeScreen: DoctorActiveScreen;
  setActiveScreen: (s: DoctorActiveScreen) => void;
  callParams: CallParams | null;
  setCallParams: (p: CallParams | null) => void;
}

const DoctorWebNavContext = createContext<DoctorWebNavContextValue | undefined>(undefined);

export function DoctorWebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<DoctorActiveScreen>('dashboard');
  const [callParams, setCallParams] = useState<CallParams | null>(null);

  return (
    <DoctorWebNavContext.Provider value={{ 
      activeScreen, 
      setActiveScreen,
      callParams,
      setCallParams
    }}>
      {children}
    </DoctorWebNavContext.Provider>
  );
}

export function useDoctorWebNav(): DoctorWebNavContextValue {
  const ctx = useContext(DoctorWebNavContext);
  if (!ctx) throw new Error('useDoctorWebNav must be used within DoctorWebNavProvider');
  return ctx;
}


