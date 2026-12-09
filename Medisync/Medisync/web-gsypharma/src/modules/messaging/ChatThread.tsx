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
  Popover,
  Fade,
  Stack,
  Alert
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
  Videocam as VideocamIcon,
  InfoOutlined as InfoIcon
} from '@mui/icons-material';
import type { Conversation, ChatMessage, UserRole } from './types';

/**
 * ChatThread — Right panel showing the active conversation messages using MUI
 * Enhanced with Messenger-style info sidebar (Media, Files)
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
  const [showInfo, setShowInfo] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    // jsdom (tests) has no scrollIntoView — guard so the thread still
    // renders there. In a real browser this always exists.
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [messages]);

  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);

  const sortedMessages = useMemo(() => {
    return [...messages].sort((a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [messages]);

  // Shared Media & Files
  const sharedMedia = useMemo(() => messages.filter(m => m.image_url), [messages]);
  const sharedFiles = useMemo(() => messages.filter(m => m.file_url && !m.image_url), [messages]);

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
      setMicError(null);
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
      // Inline error in the thread — never a browser alert dialog.
      setMicError('Could not access microphone');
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

  // Role colours: blue for staff, navy for doctor, green for patient.
  // Green here marks a role, not a status — and there is no purple.
  const roleColors: Record<string, string> = { DOCTOR: '#0f172a', STAFF: '#3b82f6', PATIENT: '#22c55e' };
  const roleLabel = conversation.role === 'DOCTOR' ? 'Doctor' : conversation.role === 'STAFF' ? 'Staff' : 'Patient';
  const isPartnerTyping = typingUsers.has(conversation.id);

  return (
    <Box sx={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Main Conversation Thread */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', borderRight: showInfo ? '1px solid #e2e8f0' : 'none' }}>
        {/* Header */}
        <Box sx={{ p: 1.5, px: 2, display: 'flex', alignItems: 'center', gap: 2, borderBottom: '1px solid #e2e8f0', zIndex: 10, background: '#ffffff' }}>
          <IconButton size="small" onClick={onBack} sx={{ display: { xs: 'flex', md: 'none' } }}>
            <ArrowBackIcon />
          </IconButton>
          <Box 
            onClick={() => setShowInfo(!showInfo)}
            sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
          >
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
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>{conversation.email}</Typography>
                </Box>
              )}
            </Box>
          </Box>

          {/* Action Buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Voice Call">
              <IconButton onClick={onCallAudio} color="primary" size="small" sx={{ bgcolor: 'rgba(59, 130, 246, 0.08)', mx: 0.5 }}>
                <CallIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Video Call">
              <IconButton onClick={onCallVideo} color="primary" size="small" sx={{ bgcolor: 'rgba(59, 130, 246, 0.08)', mx: 0.5 }}>
                <VideocamIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Conversation Info">
              <IconButton onClick={() => setShowInfo(!showInfo)} color={showInfo ? 'primary' : 'default'} size="small" sx={{ ml: 0.5 }}>
                <InfoIcon fontSize="small" />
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
          bgcolor: '#ffffff',
          '&::-webkit-scrollbar': { width: 6 },
          '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#cbd5e1', borderRadius: 3 },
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
              if (isLoggedAsTeam && conversation?.role === 'PATIENT' && isSentByTeam) {
                isSent = true;
              }

              const showDate = shouldShowDateSeparator(sortedMessages, idx);
              const isLastOfGroup = idx === sortedMessages.length - 1 ||
                (sortedMessages[idx + 1].sender_id !== msg.sender_id &&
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
                      bgcolor: isSent ? 'primary.main' : '#f8fafc',
                      border: isSent ? 'none' : '1px solid #e2e8f0',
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
                        <Paper component="a" href={msg.file_url} target="_blank" elevation={0} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, mb: 1, borderRadius: '6px', bgcolor: '#f8fafc', color: 'inherit', textDecoration: 'none', border: '1px solid #e2e8f0' }}>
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
        <Box sx={{ p: 1.5, borderTop: '1px solid #e2e8f0', bgcolor: 'background.paper' }}>
          {micError && (
            <Alert severity="error" sx={{ mb: 1.5, borderRadius: '6px', fontWeight: 700 }}>
              {micError}
            </Alert>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {!isRecording && (
              <>
                <IconButton size="small" onClick={() => fileInputRef.current?.click()} color="primary"><ImageIcon fontSize="medium" /></IconButton>
                <IconButton size="small" onClick={() => docInputRef.current?.click()} color="primary"><DocIcon fontSize="medium" /></IconButton>
                <IconButton size="small" onClick={(e) => setEmojiAnchor(e.currentTarget)} color="primary" aria-label="Add emoji"><EmojiIcon fontSize="medium" /></IconButton>
              </>
            )}

            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 5, px: 2, minHeight: 40, ml: 0.5 }}>
              {isRecording ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                  <Box sx={{ width: 8, height: 8, bgcolor: 'error.main', borderRadius: '50%' }} />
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
              }}
            >
              {text.trim() ? <SendIcon fontSize="small" /> : isRecording ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
            </IconButton>
          </Box>
        </Box>
      </Box>

      {/* Info Sidebar (Media, Files, etc.) */}
      {showInfo && (
        <Fade in={showInfo}>
          <Box sx={{
            width: { xs: '100%', sm: 320 },
            height: '100%',
            bgcolor: 'background.paper',
            borderLeft: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            '&::-webkit-scrollbar': { width: 6 },
            '&::-webkit-scrollbar-thumb': { bgcolor: '#cbd5e1', borderRadius: 3 },
          }}>
            {/* User Profile Info */}
            <Box sx={{ p: 4, pt: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <Avatar
                src={conversation.profile_picture_url}
                sx={{
                  width: 90, height: 90, borderRadius: '6px', bgcolor: 'primary.main', fontSize: '1.8rem', fontWeight: 800,
                  boxShadow: 'none'
                }}
              >
                {getInitials(conversation.name)}
              </Avatar>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit' }}>{conversation.name}</Typography>
                <Chip 
                  label={roleLabel} 
                  size="small" 
                  sx={{ mt: 1, fontWeight: 700, bgcolor: `${roleColors[conversation.role || 'PATIENT']}20`, color: roleColors[conversation.role || 'PATIENT'] }} 
                />
              </Box>
            </Box>

            <Divider sx={{ mx: 2, opacity: 0.1 }} />

            {/* Shared Media Section */}
            <Box sx={{ p: 2.5 }}>
              <Typography variant="overline" sx={{ px: 1, color: 'text.secondary', fontWeight: 800, letterSpacing: 1.2 }}>Shared Media</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1.5 }}>
                {sharedMedia.length > 0 ? (
                  sharedMedia.map((m, idx) => (
                    <Box
                      key={idx}
                      onClick={() => window.open(m.image_url!, '_blank')}
                      sx={{
                        aspectRatio: '1/1',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        bgcolor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <img src={m.image_url} alt="Media" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </Box>
                  ))
                ) : (
                  <Box sx={{ gridColumn: 'span 3', textAlign: 'center', py: 4, bgcolor: '#f8fafc', borderRadius: '6px' }}>
                    <ImageIcon sx={{ opacity: 0.2, mb: 1 }} />
                    <Typography variant="caption" sx={{ display: 'block', color: 'text.disabled' }}>No media shared</Typography>
                  </Box>
                )}
              </Box>
            </Box>

            <Divider sx={{ mx: 2, opacity: 0.1 }} />

            {/* Shared Files Section */}
            <Box sx={{ p: 2.5 }}>
              <Typography variant="overline" sx={{ px: 1, color: 'text.secondary', fontWeight: 800, letterSpacing: 1.2 }}>Shared Files</Typography>
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                {sharedFiles.length > 0 ? (
                  sharedFiles.map((m, idx) => (
                    <Paper 
                      key={idx} 
                      component="a" 
                      href={m.file_url} 
                      target="_blank" 
                      elevation={0} 
                      sx={{
                        p: 1.5,
                        borderRadius: '6px',
                        bgcolor: '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        textDecoration: 'none',
                        color: 'inherit',
                        border: '1px solid #e2e8f0',
                        '&:hover': { bgcolor: '#eff6ff', borderColor: '#3b82f6' }
                      }}
                    >
                      <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
                        <DocIcon fontSize="small" />
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.85rem' }} noWrap>{m.file_name || 'Attachment'}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.7rem' }}>{formatMessageTime(m.created_at)}</Typography>
                      </Box>
                    </Paper>
                  ))
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4, bgcolor: '#f8fafc', borderRadius: '6px' }}>
                    <DocIcon sx={{ opacity: 0.2, mb: 1 }} />
                    <Typography variant="caption" sx={{ display: 'block', color: 'text.disabled' }}>No files shared</Typography>
                  </Box>
                )}
              </Stack>
            </Box>
          </Box>
        </Fade>
      )}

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
              borderRadius: '6px',
              maxWidth: 220,
              bgcolor: 'background.paper',
              boxShadow: 'none',
              border: '1px solid #e2e8f0'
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
