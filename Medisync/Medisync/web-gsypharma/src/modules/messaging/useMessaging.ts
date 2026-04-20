import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import api from '../../api';
import socket from '../../socket';
import type { Conversation, ChatMessage, FilterTab, UserRole, Staff } from './types';

interface UseMessagingOptions {
  userRole: UserRole;
  isOpen?: boolean;
}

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

export function useMessaging({ userRole, isOpen = true }: UseMessagingOptions) {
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

  // Doctor Team acting as Staff
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(getStoredStaff());

  const currentUser = useMemo(() => getCurrentUser(), []);
  const currentUserId = currentUser?.id || '';
  const activeConvoIdRef = useRef<string>('');
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── SAVE STAFF PREF ──
  useEffect(() => {
    if (selectedStaff) {
      localStorage.setItem('doctor_selected_staff', JSON.stringify(selectedStaff));
    } else {
      localStorage.removeItem('doctor_selected_staff');
    }
  }, [selectedStaff]);

  // ── FETCH STAFF LIST (FOR DOCTOR) ──
  const fetchStaffList = useCallback(async () => {
    if (userRole !== 'DOCTOR') return;
    try {
      const { data } = await api.get('/users/staff?limit=100');
      if (data && data.staff) {
        setStaffList(data.staff);
      }
    } catch (err) {
      console.error('[Messaging] Failed to fetch staff:', err);
    }
  }, [userRole]);

  useEffect(() => {
    if (userRole === 'DOCTOR' && isOpen) {
      fetchStaffList();
    }
  }, [userRole, isOpen, fetchStaffList]);

  // ── FETCH CONVERSATIONS ──
  const fetchConversations = useCallback(async () => {
    try {
      if (!isOpen && conversations.length > 0) return;
      setLoading(prev => prev || conversations.length === 0);

      const endpoint = userRole === 'DOCTOR' && selectedStaff
        ? `/conversations?selectedStaffId=${selectedStaff.id}`
        : '/conversations';

      let directoryPromise = directoryLoaded 
        ? Promise.resolve({ data: { patients: [], staff: [] } })
        : userRole === 'PATIENT'
          ? api.get('/users/staff?limit=1000')
          : (userRole === 'DOCTOR' || userRole === 'STAFF')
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
        first_name: c.first_name || '',
        last_name: c.last_name || '',
        profile_picture_url: c.profile_picture_url,
        lastMessage: c.lastMessage || '',
        lastMessageTime: c.lastMessageTime || null,
        lastMessageSenderId: c.lastMessageSenderId,
        lastMessageSenderRole: c.lastMessageSenderRole,
        lastMessageImageUrl: c.lastMessageImageUrl,
        lastMessageAudioUrl: c.lastMessageAudioUrl,
        lastMessageFileUrl: c.lastMessageFileUrl,
        sentViaStaffId: c.sentViaStaffId ?? c.sent_via_staff_id,
        unreadCount: c.unreadCount || 0,
      }));

      // Map directory items (either staff or patients) to Conversation objects
      const fetchedItems = userRole === 'PATIENT'
        ? (dirRes.data?.staff || []).map((s: any) => ({
            id: s.id,
            email: s.email,
            role: 'STAFF' as UserRole,
            name: [s.first_name, s.last_name].filter(Boolean).join(' ') || s.email || 'Unknown',
            first_name: s.first_name || '',
            last_name: s.last_name || '',
            profile_picture_url: s.profile_picture_url,
            lastMessage: '',
            lastMessageTime: null,
            unreadCount: 0,
          }))
        : (dirRes.data?.patients || []).map((p: any) => ({
            id: p.id,
            email: p.email,
            role: 'PATIENT' as UserRole,
            name: [p.first_name, p.last_name].filter(Boolean).join(' ') || p.email || 'Unknown',
            first_name: p.first_name || '',
            last_name: p.last_name || '',
            profile_picture_url: p.profile_picture_url,
            lastMessage: '',
            lastMessageTime: null,
            unreadCount: 0,
          }));

      if (fetchedItems.length > 0) {
        setDirectoryList(fetchedItems);
      }

      const directoryToMerge = fetchedItems.length > 0 ? fetchedItems : directoryList;

      const mergedMap = new Map<string, Conversation>();
      directoryToMerge.forEach(p => mergedMap.set(p.id, p));
      activeConvos.forEach(c => {
        const existing = mergedMap.get(c.id);
        if (existing) {
          mergedMap.set(c.id, { ...existing, ...c });
        } else {
          mergedMap.set(c.id, c);
        }
      });

      // Sort by last message time, then alphabetical
      const finalArray = Array.from(mergedMap.values()).sort((a, b) => {
        if (a.lastMessageTime && b.lastMessageTime) {
          return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime();
        }
        if (a.lastMessageTime) return -1;
        if (b.lastMessageTime) return 1;
        return a.name.localeCompare(b.name);
      });

      setConversations(finalArray);
      setLoading(false);
      if (!directoryLoaded) {
        setDirectoryLoaded(true);
      }
    } catch (err) {
      console.error('[Messaging] Failed to fetch conversations:', err);
      setLoading(false);
    }
  }, [isOpen, conversations.length, userRole, selectedStaff, directoryLoaded, directoryList]);

  // ── FETCH MESSAGES FOR ACTIVE CONVERSATION ──
  const fetchMessages = useCallback(async (otherUserId: string) => {
    if (!otherUserId) return;
    try {
      setMessagesLoading(true);
      const endpoint = userRole === 'DOCTOR' && selectedStaff
        ? `/chat/messages/${otherUserId}?sentViaStaffId=${selectedStaff.id}`
        : `/chat/messages/${otherUserId}`;

      const { data } = await api.get(endpoint);
      setMessages(data?.messages || data || []);
      setMessagesLoading(false);
    } catch (err) {
      console.error('[Messaging] Failed to fetch messages:', err);
      setMessagesLoading(false);
    }
  }, [userRole, selectedStaff]);

  // ── SEND MESSAGE ──
  const sendMessage = useCallback(async (content: string, recipientId?: string, extras: { image_url?: string, audio_url?: string, file_url?: string, file_name?: string } = {}) => {
    const targetId = recipientId || activeConversation?.id;
    if (!targetId) return;
    if (!content.trim() && !extras.image_url && !extras.audio_url && !extras.file_url) return;

    try {
      await api.post('/chat/messages', {
        receiverId: targetId,
        content: content.trim() || undefined,
        sent_via_staff_id: userRole === 'DOCTOR' ? selectedStaff?.id : undefined,
        ...extras
      });
      fetchMessages(targetId);
      fetchConversations();
    } catch (err) {
      console.error('[Messaging] Failed to send message:', err);
    }
  }, [activeConversation, fetchMessages, fetchConversations, userRole, selectedStaff]);

  // ── SEND IMAGE ──
  const sendImage = useCallback(async (file: File) => {
    const targetId = activeConversation?.id;
    if (!targetId || !file) return;

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('receiverId', targetId);
      if (userRole === 'DOCTOR' && selectedStaff) {
        formData.append('sent_via_staff_id', selectedStaff.id);
      }
      const res = await api.post('/chat/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const imageUrl = res.data.imageUrl || res.data.videoUrl;
      if (imageUrl) {
        await sendMessage('', targetId, { image_url: imageUrl });
      }
    } catch (err) {
      console.error('[Messaging] Failed to send image:', err);
    }
  }, [activeConversation, userRole, selectedStaff, sendMessage]);

  // ── SEND AUDIO ──
  const sendAudio = useCallback(async (blob: Blob) => {
    const targetId = activeConversation?.id;
    if (!targetId || !blob) return;

    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice.webm');
      formData.append('receiverId', targetId);
      if (userRole === 'DOCTOR' && selectedStaff) {
        formData.append('sent_via_staff_id', selectedStaff.id);
      }
      const res = await api.post('/chat/upload-audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.audioUrl) {
        await sendMessage('', targetId, { audio_url: res.data.audioUrl });
      }
    } catch (err) {
      console.error('[Messaging] Failed to send audio:', err);
    }
  }, [activeConversation, userRole, selectedStaff, sendMessage]);

  // ── SEND FILE / DOCUMENT ──
  const sendFile = useCallback(async (file: File) => {
    const targetId = activeConversation?.id;
    if (!targetId || !file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('receiverId', targetId);
      if (userRole === 'DOCTOR' && selectedStaff) {
        formData.append('sent_via_staff_id', selectedStaff.id);
      }
      const res = await api.post('/chat/upload-file', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.fileUrl) {
        await sendMessage('', targetId, {
          file_url: res.data.fileUrl,
          file_name: res.data.fileName || file.name
        });
      }
    } catch (err) {
      console.error('[Messaging] Failed to send file:', err);
    }
  }, [activeConversation, userRole, selectedStaff, sendMessage]);

  // ── SELECT CONVERSATION ──
  const selectConversation = useCallback((convo: Conversation | null) => {
    setActiveConversation(convo);
    activeConvoIdRef.current = convo?.id || '';
    if (convo) {
      fetchMessages(convo.id);
      setConversations(prev =>
        prev.map(c => c.id === convo.id ? { ...c, unreadCount: 0 } : c)
      );
    } else {
      setMessages([]);
    }
  }, [fetchMessages]);

  const selectStaff = useCallback((staff: Staff | null) => {
    setSelectedStaff(staff);
    selectConversation(null);
    setFilterTab('all');
  }, [selectConversation]);

  const markAsRead = useCallback(async (otherUserId: string) => {
    try {
      await api.post('/chat/mark-read', { otherUserId });
      setConversations(prev =>
        prev.map(c => c.id === otherUserId ? { ...c, unreadCount: 0 } : c)
      );
    } catch { }
  }, []);

  const emitTyping = useCallback((recipientId: string) => {
    socket.emit('chat:typing', { recipientId, senderId: currentUserId });
  }, [currentUserId]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  // ── FILTERED CONVERSATIONS ──
  const filteredConversations = useMemo(() => {
    let list = conversations;

    if (userRole === 'STAFF') {
      // Staff only acts towards patients (doctors hidden)
      list = list.filter(c => c.role === 'PATIENT');
    } else if (userRole === 'DOCTOR') {
      if (!selectedStaff) return [];
      list = list.filter(c => c.role === 'PATIENT' && (!c.lastMessage || String(c.sentViaStaffId) === String(selectedStaff.id)));
    } else if (userRole === 'PATIENT') {
      // Patients only see staff members
      list = list.filter(c => c.role === 'STAFF');
    }

    // Role filter tabs
    if (filterTab === 'patients') list = list.filter(c => c.role === 'PATIENT');
    else if (filterTab === 'staff') list = list.filter(c => c.role === 'STAFF');
    else if (filterTab === 'doctors') list = list.filter(c => c.role === 'DOCTOR');

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.lastMessage?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [conversations, filterTab, search, userRole, selectedStaff]);

  // ── SOCKET EVENTS ──
  useEffect(() => {
    if (!currentUserId) return;

    socket.connect();

    // EVERY user must join their own personal room to receive messages addressed to them
    socket.emit('join', { room: `user:${currentUserId}` });
    
    // If a doctor has selected a staff, they also join the staff's room to see those messages
    if (userRole === 'DOCTOR' && selectedStaff) {
      socket.emit('join', { room: `user:${selectedStaff.id}` });
    }

    const handleNewMessage = (data: any) => {
      // Very basic filtering: if it belongs to the active thread, add it directly.
      if (data && activeConvoIdRef.current) {
        // Also handle team visibility
        const sid = data.sender_id || data.senderId;
        const rid = data.recipient_id || data.recipientId || data.receiverId;

        const isMine = sid === currentUserId;
        const isFromActive = sid === activeConvoIdRef.current;
        const isToActive = rid === activeConvoIdRef.current;

        const passesStaffCheck = userRole !== 'DOCTOR' || !selectedStaff || String(data.sentViaStaffId || data.sent_via_staff_id) === String(selectedStaff.id);

        if ((isMine || isFromActive || isToActive) && passesStaffCheck) {
          setMessages(prev => {
            const exists = prev.some(m => m.id === data.id);
            if (exists) return prev;
            return [...prev, data];
          });
        }
      }
      fetchConversations();
    };

    const handleMessageRead = () => fetchConversations();

    socket.on('chat:new_message', handleNewMessage);
    socket.on('chat:message', handleNewMessage);
    socket.on('chat:read', handleMessageRead);
    socket.on('message:read', handleMessageRead);

    return () => {
      socket.off('chat:new_message', handleNewMessage);
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:read', handleMessageRead);
      socket.off('message:read', handleMessageRead);
    };
  }, [currentUserId, fetchConversations, userRole, selectedStaff]);

  useEffect(() => {
    if (isOpen) fetchConversations();
    pollIntervalRef.current = setInterval(() => {
      fetchConversations();
    }, 30000);
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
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
    totalUnread,
    typingUsers,
    currentUserId,
    currentUser,
    userRole,
    staffList,
    selectedStaff,

    selectConversation,
    selectStaff,
    sendMessage,
    sendImage,
    sendAudio,
    sendFile,
    markAsRead,
    emitTyping,
    fetchConversations,
    fetchMessages,
  };
}
