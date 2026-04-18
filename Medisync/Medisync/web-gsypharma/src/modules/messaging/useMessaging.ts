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
  
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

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

      let patientsPromise = Promise.resolve({ data: { patients: [] } });
      if (userRole === 'DOCTOR' && selectedStaff) {
         // Pass a very high limit to ensure we get all patients for the doctor's directory
         patientsPromise = api.get('/users/patients?limit=1000&page=1');
      } else if (userRole === 'STAFF') {
         patientsPromise = api.get('/users/patients?limit=1000&page=1');
      }

      const [convoRes, patRes] = await Promise.all([
        api.get(endpoint).catch(err => { console.error('Convo fetch error:', err); return { data: [] }; }),
        patientsPromise.catch(err => { console.error('Patient fetch error:', err); return { data: { patients: [] } }; })
      ]);
      
      console.log('[DEBUG] convoRes:', convoRes.data);
      console.log('[DEBUG] patRes:', patRes.data);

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

      // Merge base patients that don't have active conversations
      const allPatients = (patRes.data?.patients || []).map((p: any) => ({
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

      const mergedMap = new Map<string, Conversation>();
      allPatients.forEach(p => mergedMap.set(p.id, p));
      activeConvos.forEach(c => {
         const existing = mergedMap.get(c.id);
         if (existing) {
            mergedMap.set(c.id, { ...existing, ...c });
         } else {
            mergedMap.set(c.id, c);
         }
      });
      
      console.log('[DEBUG] mergedMap size:', mergedMap.size);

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
    } catch (err) {
      console.error('[Messaging] Failed to fetch conversations:', err);
      setLoading(false);
    }
  }, [isOpen, conversations.length, userRole, selectedStaff]);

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
  const sendMessage = useCallback(async (content: string, recipientId?: string) => {
    const targetId = recipientId || activeConversation?.id;
    if (!targetId || !content.trim()) return;

    try {
      await api.post('/chat/messages', {
        recipientId: targetId,
        content: content.trim(),
        sent_via_staff_id: userRole === 'DOCTOR' ? selectedStaff?.id : undefined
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
      formData.append('recipientId', targetId);
      if (userRole === 'DOCTOR' && selectedStaff) {
        formData.append('sent_via_staff_id', selectedStaff.id);
      }
      await api.post('/chat/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      fetchMessages(targetId);
      fetchConversations();
    } catch (err) {
      console.error('[Messaging] Failed to send image:', err);
    }
  }, [activeConversation, fetchMessages, fetchConversations, userRole, selectedStaff]);

  // ── SEND AUDIO ──
  const sendAudio = useCallback(async (blob: Blob) => {
    const targetId = activeConversation?.id;
    if (!targetId || !blob) return;

    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice.webm');
      formData.append('recipientId', targetId);
      if (userRole === 'DOCTOR' && selectedStaff) {
        formData.append('sent_via_staff_id', selectedStaff.id);
      }
      await api.post('/chat/upload-audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      fetchMessages(targetId);
      fetchConversations();
    } catch (err) {
      console.error('[Messaging] Failed to send audio:', err);
    }
  }, [activeConversation, fetchMessages, fetchConversations, userRole, selectedStaff]);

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
    } catch {}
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
    
    // Joint socket room if doctor selects staff
    if (userRole === 'DOCTOR' && selectedStaff) {
       socket.emit('join', { room: `user:${selectedStaff.id}` });
    }

    const handleNewMessage = (data: any) => {
      // Very basic filtering: if it belongs to the active thread, add it directly.
      if (data && activeConvoIdRef.current) {
         // Also handle team visibility
         const isMine = data.sender_id === currentUserId;
         const isFromActive = data.sender_id === activeConvoIdRef.current;
         const isToActive = data.recipientId === activeConvoIdRef.current || data.recipient_id === activeConvoIdRef.current;
         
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
    markAsRead,
    emitTyping,
    fetchConversations,
    fetchMessages,
  };
}
