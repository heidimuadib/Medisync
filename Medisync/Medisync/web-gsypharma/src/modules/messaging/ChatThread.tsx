import React, { useCallback, useRef, useEffect, useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Avatar,
  IconButton,
  InputBase,
  Divider,
  CircularProgress,
  Paper,
  Tooltip,
  Chip,
  Popover
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Send as SendIcon,
  Chat as ChatIcon,
  Image as ImageIcon,
  Description as DocIcon,
  Mic as MicIcon,
  Stop as StopIcon,
  Check as CheckIcon,
  DoneAll as DoneAllIcon,
  SentimentSatisfiedAlt as EmojiIcon,
  Close as CancelIcon,
  Call as CallIcon,
  Videocam as VideocamIcon
} from '@mui/icons-material';
import type { Conversation, ChatMessage, UserRole } from './types';

/**
 * ChatThread — Right panel showing the active conversation messages using MUI
 */

interface Props {
  conversation: Conversation | null;
  messages: ChatMessage[];
  loading: boolean;
  currentUserId: string;
  typingUsers: Set<string>;
  onSendMessage: (content: string) => void;
  onSendImage: (file: File) => void;
  onSendFile: (file: File) => void;
  onSendAudio: (blob: Blob) => void;
  onBack: () => void;
  onTyping: (recipientId: string) => void;
  onCallAudio?: () => void;
  onCallVideo?: () => void;
  userRole?: UserRole;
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
  onSendFile,
  onSendAudio,
  onBack,
  onTyping,
  onCallAudio,
  onCallVideo,
  userRole,
}) => {
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);

  // Ensure messages are always sorted chronologically (oldest at top)
  const sortedMessages = useMemo(() => {
    return [...messages].sort((a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [messages]);

  const commonEmojis = ['😊', '😂', '❤️', '👍', '🙏', '🔥', '👏', '😢', '😍', '🤔', '😎', '🙌', '✨', '🎉', '💡', '✅'];

  const handleEmojiClick = (emoji: string) => {
    setText(prev => prev + emoji);
    setEmojiAnchor(null);
  };

  const handleSend = useCallback(() => {
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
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
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onTyping(conversation.id);
      }, 300);
    }
  }, [conversation, onTyping]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) onSendImage(file);
      else onSendFile(file);
      e.target.value = '';
    }
  }, [onSendImage, onSendFile]);

  const handleDocSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSendFile(file);
      e.target.value = '';
    }
  }, [onSendFile]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onSendAudio(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      alert('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  if (!conversation) {
    return (
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, p: 4, height: '100%' }}>
        <Box sx={{ p: 2, bgcolor: 'rgba(59, 130, 246, 0.08)', borderRadius: 4, color: 'primary.main' }}>
          <ChatIcon sx={{ fontSize: 40 }} />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit' }}>Select a conversation</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, textAlign: 'center' }}>
          Choose a conversation from the list to start messaging
        </Typography>
      </Box>
    );
  }

  const roleColors: Record<string, string> = { DOCTOR: '#a855f7', STAFF: '#3b82f6', PATIENT: '#22c55e' };
  const roleLabel = conversation.role === 'DOCTOR' ? 'Doctor' : conversation.role === 'STAFF' ? 'Staff' : 'Patient';
  const isPartnerTyping = typingUsers.has(conversation.id);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <Box sx={{ p: 1.5, px: 2, display: 'flex', alignItems: 'center', gap: 2, borderBottom: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(10px)' }}>
        <IconButton size="small" onClick={onBack} sx={{ display: { xs: 'flex', md: 'none' } }}>
          <ArrowBackIcon />
        </IconButton>
        <Avatar src={conversation.profile_picture_url} variant="rounded" sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: 'primary.main', fontWeight: 800, fontSize: '0.9rem' }}>
          {getInitials(conversation.name)}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, fontFamily: 'Outfit', lineHeight: 1.2 }}>{conversation.name}</Typography>
          {isPartnerTyping ? (
            <Typography variant="caption" sx={{ color: 'primary.main', fontStyle: 'italic', fontWeight: 600 }}>typing...</Typography>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip label={roleLabel} size="small" sx={{ height: 16, fontSize: '0.6rem', fontWeight: 800, bgcolor: `${roleColors[conversation.role || 'PATIENT']}20`, color: roleColors[conversation.role || 'PATIENT'] }} />
              <Typography variant="caption" color="text.secondary" noWrap>{conversation.email}</Typography>
            </Box>
          )}
        </Box>

        {/* Call Buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Voice Call">
            <IconButton onClick={onCallAudio} color="primary" sx={{ bgcolor: 'rgba(59, 130, 246, 0.08)', '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.15)' } }}>
              <CallIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Video Call">
            <IconButton onClick={onCallVideo} color="primary" sx={{ bgcolor: 'rgba(59, 130, 246, 0.08)', '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.15)' } }}>
              <VideocamIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Messages Area */}
      <Box sx={{
        flex: 1,
        overflowY: 'auto',
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        bgcolor: 'rgba(255,255,255,0.01)',
        '&::-webkit-scrollbar': { width: 6 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 3 },
      }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress size={24} /></Box>
        ) : sortedMessages.length === 0 ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4, gap: 1.5 }}>
            <Box sx={{ p: 2, bgcolor: 'rgba(59, 130, 246, 0.08)', borderRadius: 4, color: 'primary.main' }}><ChatIcon sx={{ fontSize: 32 }} /></Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>No messages yet</Typography>
            <Typography variant="caption" color="text.secondary">Send a message to start conversation</Typography>
          </Box>
        ) : (
          sortedMessages.map((msg, idx) => {
            const isLoggedAsTeam = userRole === 'DOCTOR' || userRole === 'STAFF';
            const isSentByTeam = msg.sender_role === 'DOCTOR' || msg.sender_role === 'STAFF' || msg.sender_role?.toLowerCase() === 'doctor' || msg.sender_role?.toLowerCase() === 'staff';

            let isSent = msg.sender_id === currentUserId;
            // If logged in as Team (Doctor/Staff) and chatting with a Patient, all Team messages align right.
            if (isLoggedAsTeam && conversation?.role === 'PATIENT' && isSentByTeam) {
              isSent = true;
            }

            const showDate = shouldShowDateSeparator(sortedMessages, idx);
            const isLastOfGroup = idx === sortedMessages.length - 1 ||
              (sortedMessages[idx + 1].sender_id !== msg.sender_id &&
                // Don't break groups if same team side
                !(isLoggedAsTeam && conversation?.role === 'PATIENT' && isSentByTeam && (sortedMessages[idx + 1].sender_role?.toUpperCase() === 'DOCTOR' || sortedMessages[idx + 1].sender_role?.toUpperCase() === 'STAFF')));

            return (
              <React.Fragment key={msg.id || idx}>
                {showDate && (
                  <Box sx={{ textAlign: 'center', my: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Divider sx={{ flex: 1, opacity: 0.1 }} />
                    <Typography variant="caption" sx={{ color: 'text.disabled', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.6rem' }}>
                      {formatDateSeparator(msg.created_at)}
                    </Typography>
                    <Divider sx={{ flex: 1, opacity: 0.1 }} />
                  </Box>
                )}
                <Box sx={{
                  display: 'flex',
                  justifyContent: isSent ? 'flex-end' : 'flex-start',
                  mb: isLastOfGroup ? 1.5 : 0.2,
                  alignItems: 'flex-end',
                  gap: 1
                }}>
                  {!isSent && (
                    <Avatar
                      src={conversation.profile_picture_url}
                      sx={{
                        width: 28,
                        height: 28,
                        visibility: isLastOfGroup ? 'visible' : 'hidden',
                        bgcolor: 'primary.main',
                        fontSize: '0.65rem'
                      }}
                    >
                      {getInitials(conversation.name)}
                    </Avatar>
                  )}

                  <Box sx={{
                    maxWidth: '70%',
                    p: 1.2,
                    px: 2,
                    borderRadius: isSent ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    bgcolor: isSent ? 'primary.main' : 'rgba(255,255,255,0.08)',
                    color: isSent ? '#fff' : 'text.primary',
                    position: 'relative'
                  }}>
                    {msg.image_url && (
                      <Box sx={{ mb: 1, borderRadius: 2, overflow: 'hidden', cursor: 'pointer' }} onClick={() => window.open(msg.image_url!, '_blank')}>
                        <img src={msg.image_url} alt="Shared" style={{ width: '100%', maxHeight: 300, display: 'block' }} />
                      </Box>
                    )}
                    {msg.audio_url && (
                      <Box sx={{ minWidth: 200, py: 0.5 }}>
                        <audio controls src={msg.audio_url} style={{ height: 32, width: '100%', filter: isSent ? 'invert(1) brightness(2)' : 'none' }} />
                      </Box>
                    )}
                    {msg.file_url && !msg.image_url && (
                      <Paper component="a" href={msg.file_url} target="_blank" elevation={0} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, mb: 1, borderRadius: 1.5, bgcolor: 'rgba(0,0,0,0.1)', color: 'inherit', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <DocIcon fontSize="small" />
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600 }}>{msg.file_name || 'Attachment'}</Typography>
                      </Paper>
                    )}
                    {msg.call_log ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                        {msg.call_log.status === 'missed' ? (
                          <CallIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                        ) : msg.call_log.type === 'video' ? (
                          <VideocamIcon sx={{ fontSize: 16, color: isSent ? '#fff' : 'primary.main' }} />
                        ) : (
                          <CallIcon sx={{ fontSize: 16, color: isSent ? '#fff' : 'primary.main' }} />
                        )}
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
                          {msg.content}
                        </Typography>
                      </Box>
                    ) : (
                      msg.content && <Typography variant="body2" sx={{ lineHeight: 1.4, fontSize: '0.92rem' }}>{msg.content}</Typography>
                    )}

                    {isLastOfGroup && (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5, mt: 0.5, opacity: 0.5 }}>
                        <Typography variant="caption" sx={{ fontSize: '0.6rem' }}>{formatMessageTime(msg.created_at)}</Typography>
                        {isSent && (msg.is_read ? <DoneAllIcon sx={{ fontSize: 11 }} /> : <CheckIcon sx={{ fontSize: 11 }} />)}
                      </Box>
                    )}
                  </Box>
                </Box>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </Box>

      {/* Input Area */}
      <Box sx={{ p: 1.5, borderTop: '1px solid rgba(255,255,255,0.06)', bgcolor: 'background.paper' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {!isRecording && (
            <>
              <IconButton size="small" onClick={() => fileInputRef.current?.click()} color="primary"><ImageIcon fontSize="medium" /></IconButton>
              <IconButton size="small" onClick={() => docInputRef.current?.click()} color="primary"><DocIcon fontSize="medium" /></IconButton>
              <IconButton size="small" onClick={(e) => setEmojiAnchor(e.currentTarget)} color="primary"><EmojiIcon fontSize="medium" /></IconButton>
            </>
          )}

          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 5, px: 2, minHeight: 40, ml: 0.5 }}>
            {isRecording ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                <Box sx={{ width: 8, height: 8, bgcolor: 'error.main', borderRadius: '50%', animation: 'pulse 1s infinite' }} />
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'error.main' }}>Recording Audio...</Typography>
                <Box sx={{ flex: 1 }} />
                <Tooltip title="Cancel">
                  <IconButton size="small" onClick={() => { setIsRecording(false); mediaRecorder?.stop(); setMediaRecorder(null); }}><CancelIcon fontSize="small" /></IconButton>
                </Tooltip>
              </Box>
            ) : (
              <InputBase
                multiline
                maxRows={4}
                fullWidth
                placeholder="Aa"
                value={text}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                sx={{ flex: 1, py: 1, fontSize: '0.95rem' }}
              />
            )}
          </Box>

          <IconButton
            size="small"
            onClick={isRecording ? stopRecording : text.trim() ? handleSend : startRecording}
            sx={{
              bgcolor: isRecording || text.trim() ? 'primary.main' : 'transparent',
              color: isRecording || text.trim() ? '#fff' : 'primary.main',
              '&:hover': { bgcolor: isRecording || text.trim() ? 'primary.dark' : 'rgba(59, 130, 246, 0.1)' },
              borderRadius: '50%',
              p: 1.2,
              transition: 'all 0.2s'
            }}
          >
            {text.trim() ? <SendIcon fontSize="small" /> : isRecording ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
          </IconButton>
        </Box>
      </Box>

      {/* Emoji Picker Popover */}
      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => setEmojiAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              p: 1,
              borderRadius: 3,
              maxWidth: 220,
              bgcolor: 'background.paper',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              border: '1px solid rgba(255,255,255,0.1)'
            }
          }
        }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.5 }}>
          {commonEmojis.map(emoji => (
            <IconButton key={emoji} size="small" onClick={() => handleEmojiClick(emoji)} sx={{ fontSize: '1.2rem' }}>
              {emoji}
            </IconButton>
          ))}
        </Box>
      </Popover>

      {/* Hidden Inputs */}
      <input ref={fileInputRef} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={handleFileSelect} />
      <input ref={docInputRef} type="file" accept=".pdf,.doc,.docx,.txt" style={{ display: 'none' }} onChange={handleDocSelect} />
    </Box>
  );
});

ChatThread.displayName = 'ChatThread';
