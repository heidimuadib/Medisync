import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Contact } from '../../screens/shared_chat_messages/types';

export type WebActiveScreen =
  | 'home'
  | 'dashboard'
  | 'appointments'
  | 'messages'
  | 'profile'
  | 'profile-info'
  | 'profile-family'
  | 'security'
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

export interface FloatingChat {
  id: string; // userId
  name: string;
  avatar?: string;
  role: string;
  minimized?: boolean;
  selectedStaffId?: string;
}

interface WebNavContextValue {
  activeScreen: WebActiveScreen;
  setActiveScreen: (s: WebActiveScreen) => void;
  screenParams: Record<string, any>;
  setScreenParams: (p: Record<string, any>) => void;
  navigateTo: (screen: WebActiveScreen, params?: Record<string, any>) => void;
  callParams: WebCallParams | null;
  setCallParams: (p: WebCallParams | null) => void;
  // Legacy support for doctor/patient specific fields if needed
  selectedDoctor?: any;
  setSelectedDoctor?: (d: any) => void;
  selectedContact: any | null;
  setSelectedContact: (c: any | null) => void;
  // Floating chat support
  floatingChats: FloatingChat[];
  openFloatingChat: (contact: any, selectedStaffId?: string) => void;
  closeFloatingChat: (userId: string) => void;
  toggleMinimizeFloatingChat: (userId: string) => void;
  // Persistent messaging state
  msgSelectedStaff: any | null;
  setMsgSelectedStaff: (s: any | null) => void;
}

const WebNavContext = createContext<WebNavContextValue | undefined>(undefined);

export function WebNavProvider({ children }: { children: ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<WebActiveScreen>('home');
  const [screenParams, setScreenParams] = useState<Record<string, any>>({});
  const [callParams, setCallParams] = useState<WebCallParams | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [floatingChats, setFloatingChats] = useState<FloatingChat[]>([]);

  const navigateTo = (screen: WebActiveScreen, params?: Record<string, any>) => {
    if (params) setScreenParams(params);
    else setScreenParams({});
    setActiveScreen(screen);
  };
  const [msgSelectedStaff, setMsgSelectedStaff] = useState<any | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('doctor_selected_staff');
        return raw && raw !== 'null' ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        if (msgSelectedStaff) {
          localStorage.setItem('doctor_selected_staff', JSON.stringify(msgSelectedStaff));
        } else {
          localStorage.removeItem('doctor_selected_staff');
        }
      } catch (e) { }
    }
  }, [msgSelectedStaff]);

  const openFloatingChat = (contact: any, selectedStaffId?: string) => {
    if (!contact) return;
    const userId = contact.id || contact.userId || contact._id;
    if (!userId) return;

    setFloatingChats(prev => {
      // If already open, just make sure it's not minimized
      if (prev.find(chat => chat.id === userId)) {
        return prev.map(chat =>
          chat.id === userId ? { ...chat, minimized: false } : chat
        );
      }
      // Add new chat (limit to e.g. 3-4 chats)
      const newChat: FloatingChat = {
        id: userId,
        name: `${contact.first_name || ''} ${contact.last_name || ''}`.trim() || contact.name || 'User',
        avatar: contact.profile_picture_url || contact.avatar,
        role: contact.role || 'PATIENT',
        minimized: false,
        selectedStaffId: selectedStaffId
      };
      const newList = [newChat, ...prev].slice(0, 3); // Max 3 chats
      
      // 🚀 Emit chat:opened so unread counts clear immediately
      try {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('chat:opened', { detail: { contactId: userId } }));
          // @ts-ignore
          const RN = require('react-native');
          RN?.DeviceEventEmitter?.emit?.('chat:opened', { contactId: userId });
        }
      } catch (e) {}

      return newList;
    });
  };

  const closeFloatingChat = (userId: string) => {
    // 🚀 Emit chat:closed
    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('chat:closed', { detail: { contactId: userId } }));
        // @ts-ignore
        const RN = require('react-native');
        RN?.DeviceEventEmitter?.emit?.('chat:closed', { contactId: userId });
      }
    } catch (e) {}
    setFloatingChats(prev => prev.filter(chat => chat.id !== userId));
  };

  const toggleMinimizeFloatingChat = (userId: string) => {
    setFloatingChats(prev => prev.map(chat =>
      chat.id === userId ? { ...chat, minimized: !chat.minimized } : chat
    ));
  };

  return (
    <WebNavContext.Provider value={{
      activeScreen,
      setActiveScreen,
      screenParams,
      setScreenParams,
      navigateTo,
      callParams,
      setCallParams,
      selectedDoctor,
      setSelectedDoctor,
      selectedContact,
      setSelectedContact,
      floatingChats,
      openFloatingChat,
      closeFloatingChat,
      toggleMinimizeFloatingChat,
      msgSelectedStaff,
      setMsgSelectedStaff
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
      screenParams: {},
      setScreenParams: () => { },
      navigateTo: () => { },
      callParams: null,
      setCallParams: () => { },
      selectedContact: null,
      setSelectedContact: () => { },
      floatingChats: [],
      openFloatingChat: () => { },
      closeFloatingChat: () => { },
      toggleMinimizeFloatingChat: () => { },
      msgSelectedStaff: null,
      setMsgSelectedStaff: () => { },
    };
  }
  return ctx;
}
