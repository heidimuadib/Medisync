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
  selectedContact: any | null;
  setSelectedContact: (c: any | null) => void;
}

const WebNavContext = createContext<WebNavContextValue | undefined>(undefined);

export function WebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<WebActiveScreen>('home');
  const [callParams, setCallParams] = useState<WebCallParams | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);

  return (
    <WebNavContext.Provider value={{
      activeScreen,
      setActiveScreen,
      callParams,
      setCallParams,
      selectedDoctor,
      setSelectedDoctor,
      selectedContact,
      setSelectedContact
    }}>
      {children}
    </WebNavContext.Provider>
  );
}

export function useWebNav(): WebNavContextValue {
  const ctx = useContext(WebNavContext);
  if (!ctx) {
    // Return a dummy context to avoid crashing on native platforms where WebNavProvider isn't used
    return {
      activeScreen: 'home',
      setActiveScreen: () => { },
      callParams: null,
      setCallParams: () => { },
      selectedContact: null,
      setSelectedContact: () => { },
    };
  }
  return ctx;
}
