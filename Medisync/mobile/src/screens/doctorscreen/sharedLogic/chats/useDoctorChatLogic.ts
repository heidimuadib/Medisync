import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { io, Socket } from 'socket.io-client';
import { getApiUrl, getSocketUrl } from '../../../../utils/networkConfig';

export type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
};

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
};

const getToken = async (): Promise<string | null> => {
  if (typeof window !== 'undefined' && (window as any).localStorage) {
    try { return localStorage.getItem('access_token'); } catch { return null; }
  }
  try {
    const SecureStore: any = await import('expo-secure-store');
    const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
    if (typeof getItemAsync === 'function') return await getItemAsync('access_token');
  } catch {}
  return null;
};

export function useDoctorChatLogic() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<any>(null);

  useEffect(() => {
    if (user && user.role !== 'DOCTOR') return;
  }, [user]);

  const fetchPatients = useCallback(async () => {
    try {
      setPatientsLoading(true);
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      const res = await fetch(getApiUrl('/users/patients/conversations'), { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to fetch patients');
      const data = await res.json();
      setPatients(Array.isArray(data) ? data : []);
    } catch (e) {
      setPatients([]);
    } finally { setPatientsLoading(false); }
  }, []);

  const fetchMessages = useCallback(async (patientId: string) => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      const res = await fetch(getApiUrl(`/chat/messages/${patientId}`), { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Failed to fetch messages');
      const data = await res.json();
      setMessages(Array.isArray(data) ? data.map((m: any) => ({ id: m.id, senderId: m.sender_id, senderName: m.sender_name, receiverId: m.receiver_id, content: m.content, timestamp: m.created_at, isRead: !!m.is_read, status: 'read' })) : []);
    } catch (e) {
      setMessages([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (user?.role === 'DOCTOR') fetchPatients(); }, [user, fetchPatients]);

  const scrollToBottom = () => {
    if (typeof window !== 'undefined') messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  };
  useEffect(() => { scrollToBottom(); }, [messages]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const token = await getToken();
      if (!token) return;
      const s: any = io(getSocketUrl(), { auth: { token } });
      setSocket(s);
      return () => s.disconnect();
    })();
  }, [user]);

  useEffect(() => {
    if (!socket || !selectedPatient || !user) return;
    const sorted = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sorted[0]}_${sorted[1]}`;
    socket.emit('chat:join', { roomId });

    const onMessage = (msg: any) => {
      const match = (msg.senderId === selectedPatient.id && msg.receiverId === user.id) || (msg.senderId === user.id && msg.receiverId === selectedPatient.id);
      if (!match) return;
      setMessages(prev => [...prev, { id: msg.id, senderId: msg.senderId, senderName: msg.senderName, receiverId: msg.receiverId, content: msg.messageText, timestamp: msg.sent_at, isRead: false, status: 'delivered' }]);
    };
    const onTyping = (data: { userId: string; isTyping: boolean; roomId: string }) => { if (data.userId === selectedPatient.id) setIsTyping(data.isTyping); };
    const onRead = (data: { messageId: string; roomId: string }) => { setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, isRead: true, status: 'read' } : m)); };

    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:read_receipt', onRead);
    return () => { socket.emit('chat:leave', { roomId }); socket.off('chat:message', onMessage); socket.off('chat:typing', onTyping); socket.off('chat:read_receipt', onRead); };
  }, [socket, selectedPatient, user]);

  const sendMessage = useCallback(() => {
    if (!newMessage.trim() || !selectedPatient || !socket || !user) return;
    const sorted = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sorted[0]}_${sorted[1]}`;
    const optimistic: Message = { id: `temp_${Date.now()}`, senderId: user.id, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: selectedPatient.id, content: newMessage.trim(), timestamp: new Date().toISOString(), isRead: false, status: 'sending' };
    setMessages(prev => [...prev, optimistic]);
    setNewMessage('');
    (socket as any).emit('chat:message', { roomId, receiverId: selectedPatient.id, messageText: optimistic.content });
    setTimeout(() => setMessages(prev => prev.map(m => m.id === optimistic.id ? { ...m, status: 'failed' } : m)), 10000);
  }, [newMessage, selectedPatient, socket, user]);

  const handlePatientSelect = useCallback((p: Patient | null) => { setSelectedPatient(p); if (p) { setMessages([]); fetchMessages(p.id); } }, [fetchMessages]);
  const resetToPatientList = () => setSelectedPatient(null);
  const handleTyping = () => {
    if (!socket || !selectedPatient || !user) return;
    const sorted = [String(user.id), String(selectedPatient.id)].sort();
    const roomId = `chat_${sorted[0]}_${sorted[1]}`;
    (socket as any).emit('chat:typing', { roomId, isTyping: true, userId: user.id });
    if (typingTimeout) clearTimeout(typingTimeout);
    const t = setTimeout(() => (socket as any).emit('chat:typing', { roomId, isTyping: false, userId: user.id }), 1000);
    setTypingTimeout(t);
  };

  const formatTime = (t: string) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formatDate = (t: string) => { const d = new Date(t); const today = new Date(); const y = new Date(today); y.setDate(y.getDate() - 1); if (d.toDateString() === today.toDateString()) return 'Today'; if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(); };
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

  return { user, patients, selectedPatient, messages, newMessage, setNewMessage, loading, patientsLoading, socket, isTyping, messagesEndRef, fetchPatients, fetchMessages, sendMessage, handlePatientSelect, resetToPatientList, handleTyping, formatTime, formatDate, getInitials };
}


