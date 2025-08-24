import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.web';
import io from 'socket.io-client';

// Web-specific socket URL (dynamic)
export const getSocketUrl = (): string => {
	if (typeof window !== 'undefined') {
		const hostname = window.location.hostname;
		return hostname === 'localhost' || hostname === '127.0.0.1'
			? 'http://localhost:3001'
			: `http://${hostname}:3001`;
	}
	return 'http://localhost:3001';
};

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
			console.log('Fetching patients...');
			setPatientsLoading(true);
			const token = localStorage.getItem('access_token');
			if (!token) throw new Error('No authentication token');
			const base = typeof window !== 'undefined'
				? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`)
				: 'http://localhost:3001';
			console.log('API base URL:', base);
			const response = await fetch(`${base}/api/users/patients/conversations`, { headers: { Authorization: `Bearer ${token}` } });
			if (!response.ok) throw new Error('Failed to fetch patients');
			const data = await response.json();
			console.log('Patients data received:', data);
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
			const base = typeof window !== 'undefined'
				? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`)
				: 'http://localhost:3001';
			const response = await fetch(`${base}/api/chat/messages/${patientId}`, { headers: { Authorization: `Bearer ${token}` } });
			if (!response.ok) throw new Error('Failed to fetch messages');
			const data = await response.json();
			setMessages(Array.isArray(data)
				? data.map((msg: any) => ({
					id: msg.id,
					senderId: msg.sender_id,
					senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
					receiverId: msg.receiver_id,
					content: msg.content,
					timestamp: msg.created_at,
					isRead: msg.is_read || false,
					status: 'read',
				}))
				: []);
		} catch (error) {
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
		const roomId = `chat_${Math.min(parseInt(user.id), parseInt(selectedPatient.id))}_${Math.max(parseInt(user.id), parseInt(selectedPatient.id))}`;
		socket.emit('chat:join', { roomId });
		const onMessage = (receivedMessage: any) => {
			if ((receivedMessage.senderId === selectedPatient.id && receivedMessage.receiverId === user.id) ||
				(receivedMessage.senderId === user.id && receivedMessage.receiverId === selectedPatient.id)) {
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
			}
		};
		socket.on('chat:message', onMessage);
		return () => {
			socket.emit('chat:leave', { roomId });
			socket.off('chat:message', onMessage);
		};
	}, [socket, selectedPatient, user]);

	const sendMessage = useCallback(async () => {
		if (!newMessage.trim() || !selectedPatient || !socket || !user) return;
		const messageToSend = { roomId: `chat_${Math.min(parseInt(user.id), parseInt(selectedPatient.id))}_${Math.max(parseInt(user.id), parseInt(selectedPatient.id))}`, receiverId: selectedPatient.id, messageText: newMessage.trim() };
		const optimisticMessage: Message = { id: `temp_${Date.now()}`, senderId: user.id, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: selectedPatient.id, content: newMessage.trim(), timestamp: new Date().toISOString(), isRead: false, status: 'sending' };
		setMessages((prev) => [...prev, optimisticMessage]);
		setNewMessage('');
		socket.emit('chat:message', messageToSend);
		setTimeout(() => { setMessages((prev) => prev.map((m) => (m.id === optimisticMessage.id ? { ...m, status: 'failed' } : m))); }, 10000);
	}, [newMessage, selectedPatient, socket, user]);

	const handlePatientSelect = (patient: Patient | null) => {
		setSelectedPatient(patient);
		// Only clear messages if switching to a different patient
		// or if no patient is selected
		if (patient && (!selectedPatient || selectedPatient.id !== patient.id)) {
			setMessages([]);
			fetchMessages(patient.id);
		}
		// If selecting the same patient, keep existing messages
	};

	const resetToPatientList = () => {
		// Don't clear messages, just reset the selected patient
		// This preserves the conversation history for when user returns
		setSelectedPatient(null);
		// Keep messages in state so they're preserved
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
		formatTime,
		formatDate,
		getInitials,
	};
};
