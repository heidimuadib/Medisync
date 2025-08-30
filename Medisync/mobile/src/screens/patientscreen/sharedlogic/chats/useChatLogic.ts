import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { io, Socket } from 'socket.io-client';
import { getApiUrl, getSocketUrl } from '../../../../utils/networkConfig';
import axios from 'axios';

// Platform detection and storage handling
const getToken = async (): Promise<string | null> => {
	if (typeof window !== 'undefined' && window.localStorage) {
		// Web platform
		try {
			const token = localStorage.getItem('access_token');
			console.log('Web token retrieved:', token ? 'exists' : 'null');
			return token;
		} catch (error) {
			console.error('Error accessing localStorage:', error);
			return null;
		}
	}

	// React Native platform - try SecureStore
	try {
		const SecureStore: any = await import('expo-secure-store');
		const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
		if (typeof getItemAsync === 'function') {
			const token = await getItemAsync('access_token');
			console.log('Native token retrieved:', token ? 'exists' : 'null');
			return token;
		}
	} catch (error) {
		console.error('Error importing SecureStore:', error);
	}

	console.log('No token found');
	return null;
};

// Use shared network config
const API_BASE_URL = getApiUrl('');

export interface Doctor {
	id: string;
	first_name: string;
	last_name: string;
	email: string;
	specialization: string;
	lastMessage?: string;
	lastMessageTime?: string;
	unreadCount: number;
	isOnline: boolean;
	lastSeen?: string;
}

export interface Message {
	id: string;
	sender_id: string;
	receiver_id: string;
	content: string;
	timestamp: string;
	is_read: boolean;
}

export const useChatLogic = (initialDoctor?: Doctor | null, navigation?: () => void) => {
	const { user } = useAuth();
	
	const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(initialDoctor || null);
	const [doctors, setDoctors] = useState<Doctor[]>([]);
	const [messages, setMessages] = useState<Message[]>([]);
	const [newMessage, setNewMessage] = useState('');
	const [loading, setLoading] = useState(true);
	const [socket, setSocket] = useState<Socket | null>(null);
	const [isTyping, setIsTyping] = useState(false);
	const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
	const messagesEndRef = useRef<any>(null);
	const processedMessageIds = useRef<Set<string>>(new Set());

	const fetchDoctors = async () => {
		try {
			const token = await getToken();
			if (!token) return;

			const response = await axios.get(getApiUrl('/users/doctors'), {
				headers: { Authorization: `Bearer ${token}` },
			});

			if (Array.isArray(response.data)) {
				const doctorsData = response.data.map((doctor: any) => ({
					id: doctor.id,
					first_name: doctor.first_name || '',
					last_name: doctor.last_name || '',
					email: doctor.email,
					specialization: doctor.specialization || 'General Medicine',
					lastMessage: 'No messages yet',
					lastMessageTime: undefined,
					unreadCount: 0,
					isOnline: false,
					lastSeen: 'No recent activity',
				}));
				setDoctors(doctorsData);
			}
		} catch (error) {
			console.error('Error fetching doctors:', error);
		}
	};

	const fetchMessages = async () => {
		if (!selectedDoctor) {
			console.log('No selected doctor, skipping fetchMessages');
			return;
		}
		
		try {
			setLoading(true);
			console.log('Fetching messages for doctor:', selectedDoctor.id);
			
			const token = await getToken();
			if (!token) {
				console.log('No token available, cannot fetch messages');
				setLoading(false);
				return;
			}

			const response = await axios.get(getApiUrl(`/chat/messages/${selectedDoctor.id}`), {
				headers: { Authorization: `Bearer ${token}` },
			});

			console.log('Messages response:', response.data);
			if (Array.isArray(response.data)) {
				setMessages(response.data);
				// Add existing message IDs to processed set
				response.data.forEach((msg: Message) => {
					processedMessageIds.current.add(msg.id);
				});
				console.log('Messages set:', response.data.length);
			} else {
				console.log('Invalid messages response format');
				setMessages([]);
			}
		} catch (error) {
			console.error('Error fetching messages:', error);
			setMessages([]);
		} finally {
			setLoading(false);
			console.log('Fetch messages completed');
		}
	};

	useEffect(() => {
		fetchDoctors();
	}, []);

	useEffect(() => {
		if (selectedDoctor) {
			fetchMessages();
		}
	}, [selectedDoctor]);

	useEffect(() => {
		if (!user || !selectedDoctor) return;

		const initializeSocket = async () => {
			const token = await getToken();
			if (!token) return;

			const newSocket = io(getSocketUrl(), {
				auth: { token },
			});

			newSocket.on('connect', () => {
				console.log('Connected to chat server');
				const sortedIds = [String(user.id), String(selectedDoctor.id)].sort();
				const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
				newSocket.emit('chat:join', { roomId });
			});

			newSocket.on('chat:message', (received: any) => {
				console.log('Received message:', received);
				
				// Check if we've already processed this message
				if (processedMessageIds.current.has(received.id)) {
					console.log('Message already processed, skipping:', received.id);
					return;
				}
				
				// Mark as processed
				processedMessageIds.current.add(received.id);
				
				const mapped: Message = {
					id: received.id,
					sender_id: received.senderId,
					receiver_id: received.receiverId,
					content: received.messageText,
					timestamp: received.sent_at,
					is_read: false,
				};
				
				setMessages(prev => {
					console.log('Adding new message:', received.id);
					return [...prev, mapped];
				});
				
				if (received.senderId !== user.id) {
					const sortedIds = [String(user.id), String(selectedDoctor.id)].sort();
					const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
					newSocket.emit('chat:read', { messageId: received.id, roomId });
				}
			});

			newSocket.on('chat:read_receipt', (data: { messageId: string; readBy: string; roomId: string }) => {
				setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, is_read: true } : m));
			});

			newSocket.on('chat:typing', (data: { userId: string; isTyping: boolean; roomId: string }) => {
				const sortedIds = [String(user?.id), String(selectedDoctor?.id)].sort();
				const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
				if (data.roomId === roomId && data.userId === selectedDoctor?.id) {
					setIsTyping(data.isTyping);
				}
			});

			setSocket(newSocket);
		};

		initializeSocket();

		return () => {
			if (socket) {
				socket.close();
			}
		};
	}, [user, selectedDoctor]);

	useEffect(() => {
		// Platform-agnostic scroll to bottom
		if (messagesEndRef.current) {
			if (typeof window !== 'undefined') {
				// Web platform
				messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
			} else {
				// React Native platform - scroll to end
				messagesEndRef.current.scrollToEnd({ animated: true });
			}
		}
	}, [messages]);

	const sendMessage = () => {
		if (!newMessage.trim() || !socket || !selectedDoctor || !user) return;

		const sortedIds = [String(user.id), String(selectedDoctor.id)].sort();
		const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
		const messageText = newMessage.trim();

		// Clear input immediately
		setNewMessage('');

		// Send message via socket
		socket.emit('chat:message', { roomId, receiverId: selectedDoctor.id, messageText });
	};

	const handleTyping = () => {
		if (!socket || !selectedDoctor || !user) return;
		const sortedIds = [String(user.id), String(selectedDoctor.id)].sort();
		const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;

		socket.emit('chat:typing', { roomId, isTyping: true, userId: user.id });

		if (typingTimeout) {
			clearTimeout(typingTimeout);
		}

		const timeout = setTimeout(() => {
			socket.emit('chat:typing', { roomId, isTyping: false, userId: user.id });
		}, 1000);

		setTypingTimeout(timeout);
	};

	const goBack = () => {
		setSelectedDoctor(null);
		if (navigation) {
			navigation();
		}
	};

	const handleDoctorSelect = (doctor: Doctor) => {
		setSelectedDoctor(doctor);
	};

	// Helper functions
	const formatTime = (timestamp: string) => {
		const date = new Date(timestamp);
		return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	};

	const formatDate = (timestamp: string) => {
		const date = new Date(timestamp);
		const today = new Date();
		const yesterday = new Date(today);
		yesterday.setDate(yesterday.getDate() - 1);

		if (date.toDateString() === today.toDateString()) {
			return 'Today';
		} else if (date.toDateString() === yesterday.toDateString()) {
			return 'Yesterday';
		} else {
			return date.toLocaleDateString();
		}
	};

	const getInitials = (firstName: string, lastName: string) => {
		return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
	};

	return {
		// State
		user,
		selectedDoctor,
		doctors,
		messages,
		newMessage,
		loading,
		isTyping,
		messagesEndRef,
		
		// Actions
		setNewMessage,
		sendMessage,
		handleTyping,
		goBack,
		handleDoctorSelect,
		
		// Helper functions
		formatTime,
		formatDate,
		getInitials,
	};
};
