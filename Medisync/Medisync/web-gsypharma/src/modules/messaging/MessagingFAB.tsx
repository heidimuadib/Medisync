import React, { useState, useCallback } from 'react';
import { useMessaging } from './useMessaging';
import { ConversationList } from './ConversationList';
import { ChatThread } from './ChatThread';
import type { UserRole } from './types';
import './messaging.css';

/**
 * MessagingFAB — Floating Action Button + Full-Screen Overlay
 *
 * Used on mobile for ALL roles, and optionally on desktop for patients.
 * When tapped, opens a full-screen messaging overlay with two screens:
 *   Screen 1: Chat list (search + filter + conversations)
 *   Screen 2: Chat thread (when a conversation is selected)
 */

interface Props {
  userRole: UserRole;
  /** Hide on desktop for staff/doctor (they use sidebar route instead) */
  hideOnDesktop?: boolean;
}

export const MessagingFAB: React.FC<Props> = ({ userRole, hideOnDesktop = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showThread, setShowThread] = useState(false);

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
  } = useMessaging({ userRole, isOpen });

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setShowThread(false);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  const handleSelectConvo = useCallback((convo: any) => {
    selectConversation(convo);
    setShowThread(true);
  }, [selectConversation]);

  const handleBackToList = useCallback(() => {
    setShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  return (
    <>
      {/* ─── FAB Button ─────────────────────────────────────────── */}
      <button
        className="msg-fab"
        onClick={handleOpen}
        aria-label="Open messages"
        style={{
          // Hide on desktop for non-patient roles
          ...(hideOnDesktop ? {
            // CSS will handle via media query below
          } : {}),
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        {totalUnread > 0 && (
          <span className="msg-fab-badge">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>

      {/* ─── Full-Screen Overlay ─────────────────────────────────── */}
      {isOpen && (
        <div className="msg-modal-overlay">
          {/* Overlay Header */}
          <div className="msg-modal-header">
            {showThread ? (
              <button
                className="msg-modal-close"
                onClick={handleBackToList}
                aria-label="Back to conversations"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
            ) : null}
            <span className="msg-modal-title">
              {showThread && activeConversation ? activeConversation.name : 'Messages'}
            </span>
            <button
              className="msg-modal-close"
              onClick={handleClose}
              aria-label="Close messages"
              style={{ marginLeft: 'auto' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
              </svg>
            </button>
          </div>

          {/* Content */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            {!showThread ? (
              /* Screen 1: Conversation List */
              <ConversationList
                conversations={conversations}
                activeId=""
                onSelect={handleSelectConvo}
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
            ) : (
              /* Screen 2: Chat Thread */
              <ChatThread
                conversation={activeConversation}
                messages={messages}
                loading={messagesLoading}
                currentUserId={currentUserId}
                typingUsers={typingUsers}
                onSendMessage={sendMessage}
                onSendImage={sendImage}
                onBack={handleBackToList}
                onTyping={emitTyping}
              />
            )}
          </div>
        </div>
      )}

      {/* ─── Responsive visibility for FAB ────────────────────── */}
      {hideOnDesktop && (
        <style>{`
          @media (min-width: 1024px) {
            .msg-fab { display: none !important; }
          }
        `}</style>
      )}
    </>
  );
};

export default MessagingFAB;
