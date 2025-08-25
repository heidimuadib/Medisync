import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext.web';
import io from 'socket.io-client';
import { getApiUrl, getSocketUrl } from '../../../utils/networkConfig';

export interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export const useDoctorChatLogic = () => {
  const { user } = useAuth();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && user.role !== 'DOCTOR') {
      console.error('Access Denied: Only doctors can access this screen');
      return;
    }
  }, [user]);

  // Auto-fetch patients when component mounts
  useEffect(() => {
    if (user && user.role === 'DOCTOR') {
      fetchPatients();
    }
  }, [user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => { scrollToBottom(); }, [messages]);

  // Fetch patients with conversations
  const fetchPatients = async () => {
    try {
      setPatientsLoading(true);
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No authentication token');
      const response = await fetch(getApiUrl('/users/patients/conversations'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch patients');
      const data = await response.json();
      setPatients(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      setPatients([]);
    } finally {
      setPatientsLoading(false);
    }
  };

  // Fetch messages for selected patient
  const fetchMessages = async (patientId: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No authentication token');
      const response = await fetch(getApiUrl(`/chat/messages/${patientId}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch messages');
      const data = await response.json();
      setMessages(Array.isArray(data)
        ? data.map((msg: any) => ({
            id: msg.id,
            senderId: msg.sender_id,
            senderName: msg.sender_id === user?.id
              ? `${user?.first_name || ''} ${user?.last_name || ''}`
              : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
            receiverId: msg.receiver_id,
            content: msg.content,
            timestamp: msg.created_at,
            isRead: msg.is_read || false,
            status: 'read',
          }))
        : []);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // Socket.IO setup
  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('access_token');
    if (!token) return;
    const newSocket = io(getSocketUrl(), { auth: { token } });
    setSocket(newSocket);
    return () => { newSocket.disconnect(); };
  }, [user]);

  // Socket event handlers for selected patient
  useEffect(() => {
    if (!socket || !selectedPatient || !user) return;
    const sortedIds = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
    socket.emit('chat:join', { roomId });

    const onMessage = (receivedMessage: any) => {
      const isThisConversation = (
        (receivedMessage.senderId === selectedPatient.id && receivedMessage.receiverId === user.id) ||
        (receivedMessage.senderId === user.id && receivedMessage.receiverId === selectedPatient.id)
      );
      if (!isThisConversation) return;

      setMessages((prev) => {
        if (receivedMessage.senderId === user.id) {
          return prev.map((msg) => (
            msg.id.startsWith('temp_') && msg.senderId === user.id && msg.content === receivedMessage.messageText
              ? { id: receivedMessage.id, senderId: receivedMessage.senderId, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: receivedMessage.receiverId, content: receivedMessage.messageText, timestamp: receivedMessage.sent_at, isRead: false, status: 'delivered' }
              : msg
          ));
        }
        if (prev.some((m) => m.id === receivedMessage.id)) return prev;
        return [...prev, {
          id: receivedMessage.id,
          senderId: receivedMessage.senderId,
          senderName: receivedMessage.senderId === user.id ? `${user.first_name || ''} ${user.last_name || ''}` : `${selectedPatient.first_name || ''} ${selectedPatient.last_name || ''}`,
          receiverId: receivedMessage.receiverId,
          content: receivedMessage.messageText,
          timestamp: receivedMessage.sent_at,
          isRead: false,
          status: 'delivered',
        }];
      });

      if (receivedMessage.senderId !== user.id) socket.emit('chat:read', { messageId: receivedMessage.id, roomId });
    };

    const onTyping = (data: { userId: string; isTyping: boolean; roomId: string }) => {
      if (data.roomId === roomId && data.userId === selectedPatient.id) setIsTyping(data.isTyping);
    };

    const onReadReceipt = (data: { messageId: string; readBy: string; roomId: string }) => {
      if (data.roomId !== roomId) return;
      setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, isRead: true, status: 'read' } : m));
    };

    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:read_receipt', onReadReceipt);

    return () => {
      socket.emit('chat:leave', { roomId });
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:read_receipt', onReadReceipt);
    };
  }, [socket, selectedPatient, user]);

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedPatient || !socket || !user) return;
    const sortedIds = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
    const messageToSend = { roomId, receiverId: selectedPatient.id, messageText: newMessage.trim() };
    const optimisticMessage: Message = { id: `temp_${Date.now()}`, senderId: user.id, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: selectedPatient.id, content: newMessage.trim(), timestamp: new Date().toISOString(), isRead: false, status: 'sending' };
    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage('');
    socket.emit('chat:message', messageToSend);
    setTimeout(() => { setMessages((prev) => prev.map((m) => (m.id === optimisticMessage.id ? { ...m, status: 'failed' } : m))); }, 10000);
  }, [newMessage, selectedPatient, socket, user]);

  const handlePatientSelect = (patient: Patient | null) => {
    setSelectedPatient(patient);
    if (patient && (!selectedPatient || selectedPatient.id !== patient.id)) {
      setMessages([]);
      fetchMessages(patient.id);
    }
  };

  const resetToPatientList = () => {
    setSelectedPatient(null);
  };

  const handleTyping = () => {
    if (!socket || !selectedPatient || !user) return;
    const sortedIds = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
    socket.emit('chat:typing', { roomId, isTyping: true, userId: user.id });
    if (typingTimeout) clearTimeout(typingTimeout);
    const timeout = setTimeout(() => {
      socket.emit('chat:typing', { roomId, isTyping: false, userId: user.id });
    }, 1000);
    setTypingTimeout(timeout);
  };

  const formatTime = (t: string) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formatDate = (t: string) => {
    const d = new Date(t); const today = new Date(); const y = new Date(today); y.setDate(y.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString();
  };
  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase();

  return {
    user,
    patients,
    selectedPatient,
    messages,
    newMessage,
    setNewMessage,
    loading,
    patientsLoading,
    socket,
    isTyping,
    messagesEndRef,
    fetchPatients,
    fetchMessages,
    sendMessage,
    handlePatientSelect,
    resetToPatientList,
    handleTyping,
    formatTime,
    formatDate,
    getInitials,
  };
};


