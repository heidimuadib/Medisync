import React, { useState, useEffect } from 'react';
import DesktopMessagesLayout from '../sharedUI/messages/desktopUI/DesktopMessagesLayout';
import MobileMessagesLayout from '../sharedUI/messages/mobileUI/MobileMessagesLayout';
import { usePatientMessagesData, getInitials, formatLastMessageTime } from '../sharedlogic/messages/PatientMessagesShared';
import type { DesktopDoctor } from '../sharedUI/messages/desktopUI/types';
import { usePatientWebNav } from '../../../navigation/web/PatientWebNavContext';

export default function MessagesScreen() {
  const [isMobile, setIsMobile] = useState(false);
  const { setActiveScreen, setSelectedDoctor } = usePatientWebNav();
  
  // Detect screen size for responsive behavior
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768); // Mobile breakpoint at 768px
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const { loading, searchQuery, setSearchQuery, filteredDoctors, filteredConversations } = usePatientMessagesData();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        minHeight: '100vh', 
        alignItems: 'center', 
        justifyContent: 'center', 
        background: '#f8fafc',
        padding: '20px'
      }}>
        <div style={{ 
          width: 40, 
          height: 40, 
          border: '4px solid #e2e8f0', 
          borderTop: '4px solid #3b82f6', 
          borderRadius: '50%', 
          animation: 'spin 1s linear infinite' 
        }} />
        <style>{'@keyframes spin {0% {transform: rotate(0)} 100% {transform: rotate(360deg)}}'}</style>
      </div>
    );
  }

  const userName = typeof window !== 'undefined' ? (localStorage.getItem('user') ? (() => {
    try { const u = JSON.parse(localStorage.getItem('user') as string); return `${u.first_name || ''} ${u.last_name || ''}`.trim(); } catch { return 'User'; }
  })() : 'User') : 'User';

  const initials = typeof window !== 'undefined' ? (localStorage.getItem('user') ? (() => {
    try { const u = JSON.parse(localStorage.getItem('user') as string); return getInitials(u.first_name || '', u.last_name || ''); } catch { return 'U'; }
  })() : 'U') : 'U';

  if (isMobile) {
    return (
      <MobileMessagesLayout
        userName={userName}
        initials={initials}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        doctors={filteredDoctors as any}
        conversations={filteredConversations as any}
        onSelectDoctor={(d: any) => {
          setSelectedDoctor(d);
          setActiveScreen('chat');
        }}
        formatTimeAgo={(ts: string) => formatLastMessageTime(ts)}
      />
    );
  }

  const handleSelectDoctor = (d: DesktopDoctor) => {
    setSelectedDoctor({
      id: d.id,
      first_name: d.first_name,
      last_name: d.last_name,
      email: '',
      specialization: d.specialization,
      unreadCount: 0,
      isOnline: false,
    } as any);
    setActiveScreen('chat');
  };

  // Render desktop UI for all screen sizes until mobile is ready
  return (
    <DesktopMessagesLayout
      userName={userName}
      initials={initials}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      doctors={filteredDoctors}
      conversations={filteredConversations}
      onSelectDoctor={handleSelectDoctor}
      formatLastMessageTime={(ts?: string) => formatLastMessageTime(ts)}
    />
  );
}
