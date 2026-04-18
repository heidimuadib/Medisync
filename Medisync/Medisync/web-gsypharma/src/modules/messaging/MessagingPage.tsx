import React, { useState, useCallback } from 'react';
import { useMessaging } from './useMessaging';
import { ConversationList } from './ConversationList';
import { ChatThread } from './ChatThread';
import type { UserRole } from './types';
import './messaging.css';

/**
 * MessagingPage — Full messaging page rendered inside the layout's <Outlet />
 *
 * Desktop (≥900px): Side-by-side layout (ConversationList | ChatThread)
 * Mobile  (<900px):  Single-panel — shows list OR thread based on selection
 */

interface Props {
  userRole: UserRole;
}

export const MessagingPage: React.FC<Props> = ({ userRole }) => {
  const {
    conversations,
    activeConversation,
    messages,
    loading,
    messagesLoading,
    search,
    setSearch,
    filterTab,
    setFilterTab,
    totalUnread,
    typingUsers,
    currentUserId,
    staffList,
    selectedStaff,
    selectConversation,
    selectStaff,
    sendMessage,
    sendImage,
    emitTyping,
  } = useMessaging({ userRole, isOpen: true });

  const [mobileShowThread, setMobileShowThread] = useState(false);

  const handleSelectConversation = useCallback((convo: any) => {
    selectConversation(convo);
    setMobileShowThread(true);
  }, [selectConversation]);

  const handleBack = useCallback(() => {
    setMobileShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  return (
    <div
      className="msg-container"
      style={{
        background: 'var(--msg-bg)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid var(--msg-border)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      }}
    >
      {/* Conversation List — hidden on mobile when thread is open */}
      <div style={{
        display: mobileShowThread ? 'none' : 'flex',
        flexDirection: 'column',
        width: '100%',
        maxWidth: '100%',
      }}
        className="msg-sidebar-desktop-wrap"
      >
        <ConversationList
          conversations={conversations}
          activeId={activeConversation?.id || ''}
          onSelect={handleSelectConversation}
          search={search}
          onSearchChange={setSearch}
          filterTab={filterTab}
          onFilterChange={setFilterTab}
          loading={loading}
          totalUnread={totalUnread}
          userRole={userRole}
          staffList={staffList}
          selectedStaff={selectedStaff}
          onStaffSelect={selectStaff}
        />
      </div>

      {/* Chat Thread — hidden on mobile when list is showing */}
      <div style={{
        display: mobileShowThread || activeConversation ? 'flex' : 'none',
        flexDirection: 'column',
        flex: 1,
        minWidth: 0,
        height: '100%',
      }}
        className="msg-thread-desktop-wrap"
      >
        <ChatThread
          conversation={activeConversation}
          messages={messages}
          loading={messagesLoading}
          currentUserId={currentUserId}
          typingUsers={typingUsers}
          onSendMessage={sendMessage}
          onSendImage={sendImage}
          onBack={handleBack}
          onTyping={emitTyping}
        />
      </div>

      {/* Inline styles for responsive behavior */}
      <style>{`
        @media (min-width: 901px) {
          .msg-sidebar-desktop-wrap {
            display: flex !important;
            width: 380px !important;
            min-width: 320px !important;
            max-width: 420px !important;
            border-right: 1px solid var(--msg-border);
          }
          .msg-thread-desktop-wrap {
            display: flex !important;
          }
        }
        @media (max-width: 900px) {
          .msg-sidebar-desktop-wrap {
            ${mobileShowThread ? 'display: none !important;' : 'display: flex !important; width: 100% !important; max-width: 100% !important;'}
          }
          .msg-thread-desktop-wrap {
            ${mobileShowThread ? 'display: flex !important;' : 'display: none !important;'}
          }
        }
      `}</style>
    </div>
  );
};

export default MessagingPage;
