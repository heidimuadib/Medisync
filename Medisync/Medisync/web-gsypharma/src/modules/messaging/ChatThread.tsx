import React, { useCallback, useRef, useEffect, useState } from 'react';
import type { Conversation, ChatMessage } from './types';

/**
 * ChatThread — Right panel showing the active conversation messages
 * 
 * Features:
 * - Message bubbles (sent/received) with timestamps
 * - Auto-scroll to bottom on new messages
 * - Text input with send button
 * - Image/file attachment support
 * - Typing indicators
 * - Date separators between message groups
 * - Back button for mobile navigation
 */

interface Props {
  conversation: Conversation | null;
  messages: ChatMessage[];
  loading: boolean;
  currentUserId: string;
  typingUsers: Set<string>;
  onSendMessage: (content: string) => void;
  onSendImage: (file: File) => void;
  onBack: () => void;
  onTyping: (recipientId: string) => void;
}

function formatMessageTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function formatDateSeparator(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.floor((today.getTime() - msgDate.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).filter(Boolean).join('').substring(0, 2).toUpperCase();
}

function shouldShowDateSeparator(messages: ChatMessage[], index: number): boolean {
  if (index === 0) return true;
  const currDate = new Date(messages[index].created_at).toDateString();
  const prevDate = new Date(messages[index - 1].created_at).toDateString();
  return currDate !== prevDate;
}

export const ChatThread: React.FC<Props> = React.memo(({
  conversation,
  messages,
  loading,
  currentUserId,
  typingUsers,
  onSendMessage,
  onSendImage,
  onBack,
  onTyping,
}) => {
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [text]);

  const handleSend = useCallback(() => {
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [text, onSendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (conversation) {
      // Debounced typing indicator
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onTyping(conversation.id);
      }, 300);
    }
  }, [conversation, onTyping]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSendImage(file);
      e.target.value = '';
    }
  }, [onSendImage]);

  const isPartnerTyping = conversation ? typingUsers.has(conversation.id) : false;

  // ── No conversation selected ──
  if (!conversation) {
    return (
      <div className="msg-thread">
        <div className="msg-empty-state">
          <div className="msg-empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              <path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/>
            </svg>
          </div>
          <div className="msg-empty-title">Select a conversation</div>
          <div className="msg-empty-subtitle">
            Choose a conversation from the list to start messaging
          </div>
        </div>
      </div>
    );
  }

  const roleLower = (conversation.role || '').toLowerCase();
  const roleLabel = conversation.role === 'DOCTOR' ? 'Doctor' : conversation.role === 'STAFF' ? 'Staff' : 'Patient';
  const initials = getInitials(conversation.name);

  return (
    <div className="msg-thread">
      {/* Thread Header */}
      <div className="msg-thread-header">
        <button className="msg-thread-back" onClick={onBack} aria-label="Back to conversations">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6"/>
          </svg>
        </button>
        <div className="msg-convo-avatar" style={{ flexShrink: 0 }}>
          {conversation.profile_picture_url ? (
            <img src={conversation.profile_picture_url} alt={conversation.name} style={{ width: 38, height: 38, borderRadius: 12 }} />
          ) : (
            <div className="msg-avatar-fallback" style={{ width: 38, height: 38, borderRadius: 12, fontSize: '0.8rem' }}>{initials}</div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="msg-thread-name">{conversation.name}</div>
          {isPartnerTyping ? (
            <div className="msg-thread-typing">typing...</div>
          ) : (
            <div className="msg-thread-role">
              <span className={`msg-role-badge ${roleLower}`} style={{ marginRight: 6 }}>{roleLabel}</span>
              {conversation.email || ''}
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="msg-messages">
        {loading ? (
          <div className="msg-loading"><div className="msg-spinner" /></div>
        ) : messages.length === 0 ? (
          <div className="msg-empty-state" style={{ padding: '40px 20px' }}>
            <div className="msg-empty-icon" style={{ width: 56, height: 56, borderRadius: 18 }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/>
              </svg>
            </div>
            <div className="msg-empty-title">No messages yet</div>
            <div className="msg-empty-subtitle">
              Send a message to start the conversation with {conversation.name}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isSent = msg.sender_id === currentUserId;
            const showDate = shouldShowDateSeparator(messages, idx);

            return (
              <React.Fragment key={msg.id || idx}>
                {showDate && (
                  <div className="msg-date-separator">
                    <span>{formatDateSeparator(msg.created_at)}</span>
                  </div>
                )}
                <div className={`msg-bubble-row ${isSent ? 'sent' : 'received'}`}>
                  <div className="msg-bubble">
                    {/* Image */}
                    {msg.image_url && (
                      <div className="msg-bubble-media">
                        <img
                          src={msg.image_url}
                          alt="Shared image"
                          loading="lazy"
                          onClick={() => window.open(msg.image_url!, '_blank')}
                        />
                      </div>
                    )}
                    {/* Audio */}
                    {msg.audio_url && (
                      <div className="msg-bubble-audio">
                        <audio controls preload="none" src={msg.audio_url} />
                      </div>
                    )}
                    {/* File */}
                    {msg.file_url && !msg.image_url && (
                      <a
                        href={msg.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          marginBottom: 4,
                          color: 'inherit',
                          textDecoration: 'underline',
                          fontSize: '0.82rem',
                        }}
                      >
                        📄 Attachment
                      </a>
                    )}
                    {/* Text */}
                    {msg.content && <div>{msg.content}</div>}
                    {/* Timestamp */}
                    <div className="msg-bubble-time">
                      {formatMessageTime(msg.created_at)}
                      {isSent && msg.is_read && (
                        <span style={{ marginLeft: 4, opacity: 0.7 }}>✓✓</span>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="msg-input-area">
        <div className="msg-input-wrap">
          <div className="msg-input-actions">
            <button
              className="msg-action-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach image"
              type="button"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                <circle cx="9" cy="9" r="2"/>
                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
          </div>
          <textarea
            ref={textareaRef}
            className="msg-input"
            placeholder="Type a message..."
            rows={1}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
          />
        </div>
        <button
          className="msg-send-btn"
          onClick={handleSend}
          disabled={!text.trim()}
          title="Send message"
          type="button"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m22 2-7 20-4-9-9-4z"/>
            <path d="M22 2 11 13"/>
          </svg>
        </button>
      </div>
    </div>
  );
});

ChatThread.displayName = 'ChatThread';
