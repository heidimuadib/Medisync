import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Contact } from '../../screens/shared_chat_messages/types';

export type WebActiveScreen =
  | 'home'
  | 'dashboard'
  | 'appointments'
  | 'messages'
  | 'profile'
  | 'chat'
  | 'queue'
  | 'patients'
  | 'vitals'
  | 'call';

export interface WebCallParams {
  targetId: string;
  targetName: string;
  offer?: any;
  type?: 'audio' | 'video';
}

interface WebNavContextValue {
  activeScreen: WebActiveScreen;
  setActiveScreen: (s: WebActiveScreen) => void;
  callParams: WebCallParams | null;
  setCallParams: (p: WebCallParams | null) => void;
  // Legacy support for doctor/patient specific fields if needed
  selectedDoctor?: any;
  setSelectedDoctor?: (d: any) => void;
}

const WebNavContext = createContext<WebNavContextValue | undefined>(undefined);

export function WebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<WebActiveScreen>('home');
  const [callParams, setCallParams] = useState<WebCallParams | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);

  return (
    <WebNavContext.Provider value={{
      activeScreen,
      setActiveScreen,
      callParams,
      setCallParams,
      selectedDoctor,
      setSelectedDoctor
    }}>
      {children}
    </WebNavContext.Provider>
  );
}

export function useWebNav(): WebNavContextValue {
  const ctx = useContext(WebNavContext);
  if (!ctx) throw new Error('useWebNav must be used within WebNavProvider');
  return ctx;
}
