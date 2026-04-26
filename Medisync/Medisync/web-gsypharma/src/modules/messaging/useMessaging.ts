import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import api from '../../api';
import socket from '../../socket';
import type { Conversation, ChatMessage, FilterTab, UserRole, Staff } from './types';
import { useWebRTC } from './hooks/useWebRTC';

function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getStoredStaff() {
  try {
    const raw = localStorage.getItem('doctor_selected_staff');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function useMessaging({ userRole, isOpen = true }: { userRole: UserRole, isOpen?: boolean }) {
  // 1. ALL useState hooks first
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [directoryList, setDirectoryList] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [directoryLoaded, setDirectoryLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [typingUsers] = useState<Set<string>>(new Set());
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(getStoredStaff());

  // 2. All other Hooks (useMemo, useRef, custom hooks)
  const currentUser = useMemo(() => getCurrentUser(), []);
  const currentUserId = currentUser?.id || '';
  const activeConvoIdRef = useRef<string>('');
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs for stability in effects
  const userRoleRef = useRef(userRole);
  const selectedStaffRef = useRef(selectedStaff);
  const isOpenRef = useRef(isOpen);
  const directoryLoadedRef = useRef(directoryLoaded);
  const directoryListRef = useRef(directoryList);

  useEffect(() => { userRoleRef.current = userRole; }, [userRole]);
  useEffect(() => { selectedStaffRef.current = selectedStaff; }, [selectedStaff]);
  useEffect(() => { isOpenRef.current = isOpen; }, [isOpen]);
  useEffect(() => { directoryLoadedRef.current = directoryLoaded; }, [directoryLoaded]);
  useEffect(() => { directoryListRef.current = directoryList; }, [directoryList]);

  const {
    localStream,
    remoteStream,
    isCalling,
    isRinging,
    callType,
    initiateCall: baseInitiateCall,
    answerCall,
    endCall,
    incomingOffer,
    toggleMute,
    toggleVideo
  } = useWebRTC({
    userId: currentUserId,
    onCallEnded: (details) => {
      const typeLabel = details.type === 'video' ? 'Video call' : 'Audio call';
      let logMsg = '';
      if (details.status === 'ended') {
        const mins = Math.floor((details.duration || 0) / 60);
        const secs = (details.duration || 0) % 60;
        const durStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
        logMsg = `📞 ${typeLabel} ended • ${durStr}`;
      } else if (details.status === 'missed') {
        logMsg = `🚫 Missed ${typeLabel.toLowerCase()}`;
      } else if (details.status === 'rejected') {
        logMsg = `❌ ${typeLabel} rejected`;
      }

      if (logMsg && activeConversation?.id) {
        sendMessage(logMsg, activeConversation.id, {
          call_log: {
            type: details.type,
            status: details.status,
            duration: details.duration
          }
        });
      }
    }
  });

  const initiateCall = useCallback((type: 'audio' | 'video' = 'video') => {
    if (!activeConversation) return;
    const room = activeConversation.roomId || `chat_${[currentUserId, activeConversation.id].sort().join('-')}`;
    baseInitiateCall(activeConversation.id, room, type);
  }, [activeConversation, currentUserId, baseInitiateCall]);

  // 3. Logic & Callbacks
  const fetchConversations = useCallback(async () => {
    try {
      const role = userRoleRef.current;
      const sStaff = selectedStaffRef.current;
      const dirLoaded = directoryLoadedRef.current;
      const dirList = directoryListRef.current;

      setLoading(prev => prev || false);

      const endpoint = role === 'DOCTOR' && sStaff
        ? `/conversations?selectedStaffId=${sStaff.id}`
        : '/conversations';

      const directoryPromise = dirLoaded
        ? Promise.resolve({ data: { patients: [], staff: [] } })
        : role === 'PATIENT'
          ? api.get('/users/staff?limit=1000')
          : (role === 'DOCTOR' || role === 'STAFF')
            ? api.get('/users/patients?limit=1000&page=1')
            : Promise.resolve({ data: { patients: [], staff: [] } });

      const [convoRes, dirRes] = await Promise.all([
        api.get(endpoint).catch(() => ({ data: [] })),
        directoryPromise.catch(() => ({ data: { patients: [], staff: [] } }))
      ]);

      const activeConvos = (convoRes.data || []).map((c: any) => ({
        id: c.id,
        email: c.email,
        role: c.role || 'PATIENT',
        name: c.name || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || 'Unknown',
        profile_picture_url: c.profile_picture_url,
        lastMessage: c.lastMessage || '',
        lastMessageTime: c.lastMessageTime || null,
        unreadCount: c.unreadCount || 0,
        sentViaStaffId: c.sentViaStaffId ?? c.sent_via_staff_id,
        roomId: c.roomId || `chat_${[currentUserId, c.id].sort().join('-')}`,
      }));

      const fetchedItems = role === 'PATIENT'
        ? (dirRes.data?.staff || []).map((s: any) => ({
          id: s.id,
          email: s.email,
          role: 'STAFF' as UserRole,
          name: [s.first_name, s.last_name].filter(Boolean).join(' ') || s.email || 'Unknown',
          profile_picture_url: s.profile_picture_url,
          lastMessage: '', unreadCount: 0,
          roomId: `chat_${[currentUserId, s.id].sort().join('-')}`
        }))
        : (dirRes.data?.patients || []).map((p: any) => ({
          id: p.id,
          email: p.email,
          role: 'PATIENT' as UserRole,
          name: [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || 'Unknown',
          profile_picture_url: p.profile_picture_url,
          lastMessage: '', unreadCount: 0,
          roomId: `chat_${[currentUserId, p.id].sort().join('-')}`
        }));

      if (fetchedItems.length > 0) setDirectoryList(fetchedItems);
      const itemsToMerge = fetchedItems.length > 0 ? fetchedItems : dirList;
      const mergedMap = new Map<string, Conversation>();
      itemsToMerge.forEach(p => mergedMap.set(p.id, p));
      activeConvos.forEach(c => {
        const existing = mergedMap.get(c.id);
        if (existing) mergedMap.set(c.id, { ...existing, ...c });
        else mergedMap.set(c.id, c);
      });

      const finalArray = Array.from(mergedMap.values()).sort((a, b) => {
        if (a.lastMessageTime && b.lastMessageTime) return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime();
        return a.name.localeCompare(b.name);
      });

      setConversations(finalArray.map(c =>
        (activeConvoIdRef.current && String(c.id) === String(activeConvoIdRef.current)) ? { ...c, unreadCount: 0 } : c
      ));
      setLoading(false);
      setDirectoryLoaded(true);
    } catch (err) {
      setLoading(false);
    }
  }, []); // Truly stable callback using refs

  const fetchMessages = useCallback(async (otherUserId: string) => {
    if (!otherUserId) return;
    try {
      setMessagesLoading(true);
      const role = userRoleRef.current;
      const sStaff = selectedStaffRef.current;
      const endpoint = role === 'DOCTOR' && sStaff
        ? `/chat/messages/${otherUserId}?sentViaStaffId=${sStaff.id}`
        : `/chat/messages/${otherUserId}`;
      const { data } = await api.get(endpoint);
      setMessages(data?.messages || data || []);
      setMessagesLoading(false);
    } catch (err) {
      setMessagesLoading(false);
    }
  }, []);

  const selectConversation = useCallback((convo: Conversation | null) => {
    setActiveConversation(convo);
    activeConvoIdRef.current = convo?.id || '';
    if (convo) {
      fetchMessages(convo.id);
      setConversations(prev => prev.map(c => String(c.id) === String(convo.id) ? { ...c, unreadCount: 0 } : c));
      socket.emit('chat:read', { roomId: `chat_${[currentUserId, convo.id].sort().join('-')}`, contactId: convo.id });
    } else {
      setMessages([]);
    }
  }, [fetchMessages, currentUserId]);

  const sendMessage = useCallback(async (content: string, recipientId?: string, extras: any = {}) => {
    const targetId = recipientId || activeConversation?.id;
    if (!targetId) return;
    try {
      await api.post('/chat/messages', {
        receiverId: targetId,
        content: content.trim() || undefined,
        sent_via_staff_id: userRoleRef.current === 'DOCTOR' ? selectedStaffRef.current?.id : undefined,
        ...extras
      });
      fetchMessages(targetId);
      fetchConversations();
    } catch (err) { }
  }, [activeConversation, fetchMessages, fetchConversations]);

  const sendImage = useCallback(async (file: File) => {
    const targetId = activeConversation?.id;
    if (!targetId || !file) return;
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('receiverId', targetId);
      if (userRoleRef.current === 'DOCTOR' && selectedStaffRef.current) formData.append('sent_via_staff_id', selectedStaffRef.current.id);
      const res = await api.post('/chat/upload-image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data.imageUrl) await sendMessage('', targetId, { image_url: res.data.imageUrl });
      else if (res.data.videoUrl) await sendMessage('', targetId, { video_url: res.data.videoUrl });
    } catch (err) { console.error('Upload image error:', err); }
  }, [activeConversation, sendMessage]);

  const sendAudio = useCallback(async (blob: Blob) => {
    const targetId = activeConversation?.id;
    if (!targetId || !blob) return;
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice.webm');
      formData.append('receiverId', targetId);
      if (userRoleRef.current === 'DOCTOR' && selectedStaffRef.current) formData.append('sent_via_staff_id', selectedStaffRef.current.id);
      const res = await api.post('/chat/upload-audio', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data.audioUrl) await sendMessage('', targetId, { audio_url: res.data.audioUrl });
    } catch (err) { console.error('Upload audio error:', err); }
  }, [activeConversation, sendMessage]);

  const sendFile = useCallback(async (file: File) => {
    const targetId = activeConversation?.id;
    if (!targetId || !file) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('receiverId', targetId);
      if (userRoleRef.current === 'DOCTOR' && selectedStaffRef.current) formData.append('sent_via_staff_id', selectedStaffRef.current.id);
      const res = await api.post('/chat/upload-file', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data.fileUrl) await sendMessage('', targetId, { file_url: res.data.fileUrl, file_name: res.data.fileName || file.name });
    } catch (err) { console.error('Upload file error:', err); }
  }, [activeConversation, sendMessage]);

  const filteredConversations = useMemo(() => {
    let list = conversations;
    const role = userRole;
    const sStaff = selectedStaff;

    if (role === 'STAFF') list = list.filter(c => c.role === 'PATIENT');
    else if (role === 'DOCTOR') {
      if (!sStaff) return [];
      list = list.filter(c => c.role === 'PATIENT' && (!c.lastMessage || String(c.sentViaStaffId) === String(sStaff.id)));
    } else if (role === 'PATIENT') list = list.filter(c => c.role === 'STAFF');

    if (filterTab === 'patients') list = list.filter(c => c.role === 'PATIENT');
    else if (filterTab === 'staff') list = list.filter(c => c.role === 'STAFF');
    else if (filterTab === 'doctors') list = list.filter(c => c.role === 'DOCTOR');

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.lastMessage?.toLowerCase().includes(q));
    }
    return list;
  }, [conversations, filterTab, search, userRole, selectedStaff]);

  useEffect(() => {
    if (userRole === 'DOCTOR' && isOpen) {
      api.get('/users/staff?limit=100').then(({ data }) => {
        if (data && data.staff) setStaffList(data.staff);
      }).catch(() => { });
    }
  }, [userRole, isOpen]);

  useEffect(() => {
    if (selectedStaff) localStorage.setItem('doctor_selected_staff', JSON.stringify(selectedStaff));
    else localStorage.removeItem('doctor_selected_staff');
  }, [selectedStaff]);

  // Stabilize socket handlers
  useEffect(() => {
    if (!currentUserId) return;

    socket.connect();
    socket.emit('join', { room: `user:${currentUserId}` });

    const handleNewMessage = (data: any) => {
      const sid = data.sender_id || data.senderId;
      const rid = data.recipient_id || data.recipientId || data.receiverId;
      const isActive = activeConvoIdRef.current && (String(sid) === String(activeConvoIdRef.current) || String(rid) === String(activeConvoIdRef.current));
      const passesStaff = userRoleRef.current !== 'DOCTOR' || !selectedStaffRef.current || String(data.sentViaStaffId || data.sent_via_staff_id) === String(selectedStaffRef.current.id);

      if (isActive && passesStaff) {
        if (sid !== currentUserId) {
          socket.emit('chat:read', { messageId: data.id, roomId: data.roomId });
          setConversations(prev => prev.map(c => String(c.id) === String(sid) ? { ...c, unreadCount: 0 } : c));
        }
        setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
      }
      fetchConversations();
    };

    const handleReadReceipt = (data: any) => {
      if (activeConvoIdRef.current && (String(data.contactId) === String(activeConvoIdRef.current) || String(data.userId) === String(activeConvoIdRef.current))) {
        setMessages(prev => prev.map(m => (!data.messageId || m.id === data.messageId) ? { ...m, is_read: true } : m));
      }
      fetchConversations();
    };

    socket.on('chat:new_message', handleNewMessage);
    socket.on('chat:message', handleNewMessage);
    socket.on('chat:read_receipt', handleReadReceipt);

    return () => {
      socket.off('chat:new_message', handleNewMessage);
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:read_receipt', handleReadReceipt);
    };
  }, [currentUserId, fetchConversations]); // Stable fetchConversations as dependency

  useEffect(() => {
    if (isOpen) fetchConversations();
    pollIntervalRef.current = setInterval(() => fetchConversations(), 30000);
    return () => { if (pollIntervalRef.current) clearInterval(pollIntervalRef.current); };
  }, [isOpen, fetchConversations]);

  return {
    conversations: filteredConversations,
    allConversations: conversations,
    activeConversation,
    messages,
    loading,
    messagesLoading,
    search,
    setSearch,
    filterTab,
    setFilterTab,
    totalUnread: conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    typingUsers,
    currentUserId,
    currentUser,
    userRole,
    staffList,
    selectedStaff,
    localStream,
    remoteStream,
    isCalling,
    isRinging,
    callType,
    initiateCall,
    answerCall,
    endCall,
    incomingOffer,
    toggleMute,
    toggleVideo,
    selectConversation,
    sendMessage,
    sendImage,
    sendAudio,
    sendFile,
    fetchConversations,
    fetchMessages,
    selectStaff: (staff: Staff | null) => { setSelectedStaff(staff); selectConversation(null); setFilterTab('all'); },
    markAsRead: async (otherUserId: string) => {
      socket.emit('chat:read', { roomId: `chat_${[currentUserId, otherUserId].sort().join('-')}`, contactId: otherUserId });
      setConversations(prev => prev.map(c => String(c.id) === String(otherUserId) ? { ...c, unreadCount: 0 } : c));
    },
    emitTyping: (recipientId: string) => socket.emit('chat:typing', { recipientId, senderId: currentUserId })
  };
}
