import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Contact, Message } from '../types/chat.types';
import { buildRoomId, createSocket, fetchMessages } from '../services/chat.service';
import { invalidateContactsCache } from '../services/contacts.service';
import { useAuth } from '../../../context/AuthContext';

export function useChat(contact: Contact | null) {
	const { user } = useAuth();
	const [messages, setMessages] = useState<Message[]>([]);
	const [newMessage, setNewMessage] = useState<string>('');
	const [loading, setLoading] = useState<boolean>(true);
	const [loadingMore, setLoadingMore] = useState<boolean>(false);
	const [hasMoreMessages, setHasMoreMessages] = useState<boolean>(true);
	const [currentPage, setCurrentPage] = useState<number>(1);
	const [isTyping, setIsTyping] = useState<boolean>(false);
	const [socketInstance, setSocketInstance] = useState<any>(null);
	const typingTimeoutRef = useRef<any>(null);
	const messagesEndRef = useRef<any>(null);

	const roomId = useMemo(() => (user?.id && contact?.id ? buildRoomId(user.id, contact.id) : ''), [user?.id, contact?.id]);

	const loadMessages = useCallback(async (page: number = 1, append: boolean = false) => {
		if (!contact?.id) { setMessages([]); setLoading(false); return; }
		
		if (append) {
			setLoadingMore(true);
		} else {
			setLoading(true);
		}
		
		try {
			const result = await fetchMessages(contact.id, page, 50);
			const newMessages = result.messages;
			
			if (append) {
				// Prepend older messages to the beginning
				setMessages(prev => [...newMessages, ...prev]);
			} else {
				// Replace all messages (initial load)
				setMessages(newMessages);
			}
			
			setHasMoreMessages(result.pagination.hasMore);
			setCurrentPage(page);
		} finally { 
			setLoading(false);
			setLoadingMore(false);
		}
	}, [contact?.id]);

	const loadMoreMessages = useCallback(async () => {
		if (!hasMoreMessages || loadingMore) return;
		await loadMessages(currentPage + 1, true);
	}, [hasMoreMessages, loadingMore, currentPage, loadMessages]);

	useEffect(() => { loadMessages(); }, [loadMessages]);

	useEffect(() => {
		let mounted = true;
		(async () => {
			const s = await createSocket();
			if (!mounted || !s) return;
			setSocketInstance(s);
		})();
		return () => { mounted = false; };
	}, []);

	useEffect(() => {
		if (!socketInstance || !roomId) return;
		console.log('🔌 Joining room:', roomId);
		socketInstance.emit('chat:join', { roomId });

		const onMessage = (msg: any) => {
			console.log('📬 Received real-time message:', msg);
			const mapped: Message = {
				id: msg.id,
				senderId: msg.senderId,
				receiverId: msg.receiverId,
				content: msg.messageText,
				timestamp: msg.sent_at,
				isRead: false,
				status: 'delivered',
			};
			setMessages((prev) => {
				// Check if message already exists to prevent duplicates
				const exists = prev.some(m => m.id === mapped.id || 
					(m.content === mapped.content && m.senderId === mapped.senderId && 
					 Math.abs(new Date(m.timestamp).getTime() - new Date(mapped.timestamp).getTime()) < 5000));
				if (exists) {
					console.log('⚠️ Duplicate message ignored');
					return prev;
				}
				
				// Replace optimistic message if it exists
				const optimisticIndex = prev.findIndex(m => 
					m.id.startsWith('temp_') && 
					m.content === mapped.content && 
					m.senderId === mapped.senderId
				);
				if (optimisticIndex !== -1) {
					console.log('✅ Replacing optimistic message');
					const newMessages = [...prev];
					newMessages[optimisticIndex] = mapped;
					return newMessages;
				}
				
				console.log('➕ Adding new message to list');
				return [...prev, mapped];
			});
		};
		const onTyping = (data: { userId: string; isTyping: boolean; roomId: string }) => {
			if (data.roomId === roomId && data.userId === contact?.id) setIsTyping(data.isTyping);
		};
		const onRead = (data: { messageId: string; roomId: string }) => {
			setMessages((prev) => prev.map((m) => (m.id === data.messageId ? { ...m, isRead: true, status: 'read' } : m)));
		};

		socketInstance.on('chat:message', onMessage);
		socketInstance.on('chat:typing', onTyping);
		socketInstance.on('chat:read_receipt', onRead);

		return () => {
			socketInstance.emit('chat:leave', { roomId });
			socketInstance.off('chat:message', onMessage);
			socketInstance.off('chat:typing', onTyping);
			socketInstance.off('chat:read_receipt', onRead);
		};
	}, [socketInstance, roomId, contact?.id]);

	useEffect(() => {
		if (messagesEndRef.current) {
			if (typeof window !== 'undefined') messagesEndRef.current.scrollIntoView?.({ behavior: 'smooth' });
			else messagesEndRef.current.scrollToEnd?.({ animated: true });
		}
	}, [messages]);

	const sendMessage = useCallback(() => {
		console.log('📤 sendMessage called');
		console.log('📝 newMessage:', newMessage);
		console.log('🔌 socketInstance:', !!socketInstance);
		console.log('👤 user?.id:', user?.id);
		console.log('📧 contact?.id:', contact?.id);
		
		if (!newMessage.trim()) {
			console.log('❌ No message content');
			return;
		}
		if (!socketInstance) {
			console.log('❌ No socket instance');
			return;
		}
		if (!contact?.id) {
			console.log('❌ No contact ID');
			return;
		}
		if (!user?.id) {
			console.log('❌ No user ID');
			return;
		}
		
		const optimistic: Message = {
			id: `temp_${Date.now()}`,
			senderId: String(user.id),
			receiverId: String(contact.id),
			content: newMessage.trim(),
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
		};
		
		console.log('✅ Creating optimistic message:', optimistic);
		setMessages((prev) => [...prev, optimistic]);
		setNewMessage('');
		
		const emitData = { roomId, receiverId: contact.id, messageText: optimistic.content };
		console.log('📡 Emitting to socket:', emitData);
		socketInstance.emit('chat:message', emitData);
		
		// Invalidate contacts cache to refresh conversation list
		invalidateContactsCache();
		
		setTimeout(() => setMessages(prev => prev.map(m => m.id === optimistic.id ? { ...m, status: 'failed' } : m)), 10000);
	}, [newMessage, socketInstance, contact?.id, user?.id, roomId]);

	const handleTyping = useCallback(() => {
		if (!socketInstance || !contact?.id || !user?.id) return;
		socketInstance.emit('chat:typing', { roomId, isTyping: true, userId: user.id });
		if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
		typingTimeoutRef.current = setTimeout(() => socketInstance.emit('chat:typing', { roomId, isTyping: false, userId: user.id }), 1000);
	}, [socketInstance, contact?.id, user?.id, roomId]);

	const markAsRead = useCallback((messageId: string) => {
		if (!socketInstance) return;
		socketInstance.emit('chat:read', { messageId, roomId });
	}, [socketInstance, roomId]);

	const formatTime = (t: string) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	const formatDate = (t: string) => { const d = new Date(t); const today = new Date(); const y = new Date(today); y.setDate(y.getDate() - 1); if (d.toDateString() === today.toDateString()) return 'Today'; if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(); };
	const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

	return { 
		messages, 
		newMessage, 
		setNewMessage, 
		loading, 
		loadingMore,
		hasMoreMessages,
		loadMoreMessages,
		isTyping, 
		messagesEndRef, 
		sendMessage, 
		handleTyping, 
		markAsRead, 
		formatTime, 
		formatDate, 
		getInitials 
	};
}


