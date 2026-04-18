import React, { useCallback } from 'react';
import type { Conversation, FilterTab, UserRole, Staff } from './types';

/**
 * ConversationList — Left panel showing all chat conversations
 * 
 * Features:
 * - Search bar with live filtering
 * - Role-based filter tabs (All / Patients / Staff / Doctors)
 * - Conversation items with avatar, name, last message, timestamp, unread badge
 * - Memoized items for performance
 */

interface Props {
  conversations: Conversation[];
  activeId: string;
  onSelect: (convo: Conversation) => void;
  search: string;
  onSearchChange: (val: string) => void;
  filterTab: FilterTab;
  onFilterChange: (tab: FilterTab) => void;
  loading: boolean;
  totalUnread: number;
  userRole: UserRole;
  staffList?: Staff[];
  selectedStaff?: Staff | null;
  onStaffSelect?: (staff: Staff | null) => void;
}

// Show different filter options based on role
function getFilterTabs(role: UserRole): { key: FilterTab; label: string }[] {
  switch (role) {
    case 'PATIENT':
      return [
        { key: 'all', label: 'All' },
        { key: 'staff', label: 'Staff' },
        { key: 'doctors', label: 'Doctors' },
      ];
    case 'STAFF':
      return [{ key: 'all', label: 'All' }];
    case 'DOCTOR':
      return [{ key: 'all', label: 'All' }];
    default:
      return [{ key: 'all', label: 'All' }];
  }
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHr < 24) return `${diffHr}h`;
  if (diffDay < 7) return `${diffDay}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .filter(Boolean)
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

export const ConversationList: React.FC<Props> = React.memo(({
  conversations,
  activeId,
  onSelect,
  search,
  onSearchChange,
  filterTab,
  onFilterChange,
  loading,
  totalUnread,
  userRole,
  staffList,
  selectedStaff,
  onStaffSelect,
}) => {
  const filterTabs = getFilterTabs(userRole);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value);
  }, [onSearchChange]);

  return (
    <div className="msg-sidebar">
      {/* Header */}
      <div className="msg-sidebar-header">
        <div className="msg-sidebar-title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Messages
          {totalUnread > 0 && (
            <span className="msg-badge-inline">{totalUnread > 99 ? '99+' : totalUnread}</span>
          )}
        </div>
      </div>

      {userRole === 'DOCTOR' && onStaffSelect && staffList && (
        <div style={{ padding: '0 20px 12px' }}>
          <select 
            style={{ 
              width: '100%', 
              padding: '8px 12px', 
              borderRadius: '8px', 
              border: '1px solid var(--msg-border)', 
              background: 'var(--msg-input-bg)',
              color: 'var(--msg-text)',
              outline: 'none',
              fontFamily: 'Inter',
              fontSize: '0.85rem'
            }}
            value={selectedStaff?.id || ''}
            onChange={(e) => {
               const st = staffList.find(s => s.id === e.target.value);
               onStaffSelect(st || null);
            }}
          >
            <option value="">-- Select Staff Team --</option>
            {staffList.map(st => (
              <option key={st.id} value={st.id}>
                {st.first_name} {st.last_name} ({st.email})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Search */}
      <div className="msg-search-wrap">
        <svg className="msg-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.3-4.3"/>
        </svg>
        <input
          className="msg-search"
          type="text"
          placeholder="Search conversations..."
          value={search}
          onChange={handleSearchChange}
        />
      </div>

      {/* Filter Tabs */}
      {filterTabs.length > 1 && (
        <div className="msg-filter-tabs">
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              className={`msg-filter-tab${filterTab === tab.key ? ' active' : ''}`}
              onClick={() => onFilterChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Conversation List */}
      <div className="msg-convo-list">
        {loading && conversations.length === 0 ? (
          <div className="msg-loading">
            <div className="msg-spinner" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="msg-empty-state" style={{ padding: '32px 16px' }}>
            <div className="msg-empty-icon" style={{ width: 52, height: 52, borderRadius: 16 }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <div className="msg-empty-title" style={{ fontSize: '0.95rem' }}>No conversations</div>
            <div className="msg-empty-subtitle" style={{ fontSize: '0.78rem' }}>
              {search ? 'No matches found' : 'Start a conversation to see it here'}
            </div>
          </div>
        ) : (
          conversations.map(convo => (
            <ConversationItem
              key={convo.id}
              convo={convo}
              isActive={activeId === convo.id}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </div>
  );
});

ConversationList.displayName = 'ConversationList';

/* ─── Individual Conversation Item ──────────────────────────── */

interface ItemProps {
  convo: Conversation;
  isActive: boolean;
  onSelect: (convo: Conversation) => void;
}

const ConversationItem: React.FC<ItemProps> = React.memo(({ convo, isActive, onSelect }) => {
  const handleClick = useCallback(() => onSelect(convo), [onSelect, convo]);
  const initials = getInitials(convo.name);
  const roleLower = (convo.role || '').toLowerCase();

  return (
    <div
      className={`msg-convo-item${isActive ? ' active' : ''}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && handleClick()}
    >
      {/* Avatar */}
      <div className="msg-convo-avatar">
        {convo.profile_picture_url ? (
          <img src={convo.profile_picture_url} alt={convo.name} />
        ) : (
          <div className="msg-avatar-fallback">{initials}</div>
        )}
      </div>

      {/* Info */}
      <div className="msg-convo-info">
        <div className="msg-convo-name">
          {convo.name}
          {convo.role && (
            <span className={`msg-role-badge ${roleLower}`}>
              {convo.role === 'DOCTOR' ? 'Dr' : convo.role === 'STAFF' ? 'Staff' : 'Patient'}
            </span>
          )}
        </div>
        <div className="msg-convo-preview">
          {convo.lastMessage || 'No messages yet'}
        </div>
      </div>

      {/* Meta */}
      <div className="msg-convo-meta">
        {convo.lastMessageTime && (
          <span className="msg-convo-time">{formatTime(convo.lastMessageTime)}</span>
        )}
        {convo.unreadCount > 0 && (
          <span className="msg-unread-badge">
            {convo.unreadCount > 99 ? '99+' : convo.unreadCount}
          </span>
        )}
      </div>
    </div>
  );
});

ConversationItem.displayName = 'ConversationItem';
