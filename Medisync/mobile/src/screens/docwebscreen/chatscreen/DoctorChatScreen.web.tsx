import React, { useState, useEffect } from 'react';
import ChatDesktopUI from './ChatDesktopUI';
import ChatMobileUI from './ChatMobileUI';
import { useChatLogic } from '../shared/useChatLogic';

interface DoctorChatScreenProps {
  selectedPatient?: any;
  onBackToMessages?: () => void;
}

export default function DoctorChatScreen({ selectedPatient, onBackToMessages }: DoctorChatScreenProps) {
  const [isMobile, setIsMobile] = useState(false);
  const logic = useChatLogic();

  useEffect(() => {
    const handleResize = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
    handleResize();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  return isMobile ? (
    <ChatMobileUI {...logic} selectedPatient={selectedPatient} onBackToMessages={onBackToMessages || (() => {})} />
  ) : (
    <ChatDesktopUI {...logic} selectedPatient={selectedPatient} onBackToMessages={onBackToMessages || (() => {})} />
  );
}


