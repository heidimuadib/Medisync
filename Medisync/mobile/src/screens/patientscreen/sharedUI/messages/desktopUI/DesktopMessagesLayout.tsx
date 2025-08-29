import React from 'react';
import DesktopHeader from './DesktopHeader';
import DesktopSearch from './DesktopSearch';
import DesktopDoctorList from './DesktopDoctorList';
import DesktopConversationList from './DesktopConversationList';
import type { DesktopDoctor, FormatLastMessageTime } from './types';

type Props = {
  userName?: string;
  initials?: string;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  doctors: DesktopDoctor[];
  conversations: DesktopDoctor[];
  onSelectDoctor: (doctor: DesktopDoctor) => void;
  formatLastMessageTime: FormatLastMessageTime;
};

export default function DesktopMessagesLayout({ userName, initials, searchQuery, onSearchChange, doctors, conversations, onSelectDoctor, formatLastMessageTime }: Props) {
  return (
    <div className="desktop-container">
      <DesktopHeader title="Messages" userName={userName} initials={initials} />

      <div className="desktop-content">
        <div className="desktop-left-panel">
          <DesktopSearch value={searchQuery} onChange={onSearchChange} />
          <div className="desktop-section-title">Available Doctors</div>
          <DesktopDoctorList doctors={doctors} onSelect={onSelectDoctor} />
        </div>

        <div className="desktop-right-panel">
          <div className="desktop-section-title">Recent Conversations</div>
          <DesktopConversationList
            conversations={conversations}
            onSelect={onSelectDoctor}
            formatLastMessageTime={formatLastMessageTime}
          />
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .desktop-container { padding: 20px; }
        .desktop-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .desktop-header-title { font-size: 24px; font-weight: 700; color: #1e293b; }
        .desktop-user-info { display: flex; align-items: center; gap: 10px; }
        .desktop-user-name { color: #64748b; font-weight: 500; }
        .desktop-user-avatar { width: 36px; height: 36px; border-radius: 50%; background: #3b82f6; display:flex; align-items:center; justify-content:center; }
        .desktop-user-avatar-text { color: #fff; font-weight: 700; }
        .desktop-content { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; }
        .desktop-section-title { font-size: 16px; font-weight: 600; color: #1e293b; margin: 12px 0; }
        .desktop-search { display:flex; align-items:center; gap:8px; background:#f1f5f9; border-radius:8px; padding:8px 12px; }
        .desktop-search-icon { font-size: 16px; }
        .desktop-search-input { flex:1; border:none; background:transparent; outline:none; padding:6px; font-size:14px; }
        .desktop-list { display:flex; flex-direction:column; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden; background:#fff; }
        .desktop-row { display:flex; gap:12px; padding:12px; cursor:pointer; border-bottom:1px solid #e2e8f0; }
        .desktop-row:hover { background:#f8fafc; }
        .desktop-avatar { width:40px; height:40px; border-radius:50%; background:#3b82f6; display:flex; align-items:center; justify-content:center; }
        .desktop-avatar-text { color:#fff; font-weight:700; }
        .desktop-row-main { flex:1; display:flex; flex-direction:column; }
        .desktop-row-name { font-weight:600; color:#1e293b; }
        .desktop-row-sub { font-size:12px; color:#64748b; }
        .desktop-row-meta { display:flex; justify-content:space-between; }
        .desktop-row-time { font-size:12px; color:#64748b; }
        .desktop-row-last { font-size:14px; color:#64748b; margin-top:4px; }
        .desktop-empty { text-align:center; padding:24px; color:#64748b; }
        .desktop-empty-icon { font-size:28px; margin-bottom:8px; }
        .desktop-empty-title { font-weight:600; }
        .desktop-empty-sub { font-size:14px; }
        @media (max-width: 767px) { .desktop-content { grid-template-columns: 1fr; } }
      ` }} />
    </div>
  );
}
