import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Contact, Message } from '../types/chat.types';
import { buildRoomId, createSocket, fetchMessages } from '../services/chat.service';
import { invalidateContactsCache } from '../services/contacts.service';
import { useAuth } from '../../../context/AuthContext';

// Module-level session cache so it persists across unmounts/remounts
const sessionMessageCache: Map<string, Message[]> = new Map<string, Message[]>();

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
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const markAsReadRef = useRef<Set<string>>(new Set());

  // Stable room id for this chat (patient <-> doctor/staff)
  const roomId = useMemo(
    () => {
      console.log('[chat] buildRoomId RAW:', { myUserObj: user, contactObj: contact });
      const rid = (user?.id && contact?.id ? buildRoomId(user.id, contact.id) : '');
      console.log('[chat] buildRoomId:', { myUserId: user?.id, otherUserId: contact?.id, roomId: rid});
      return rid;
    },
    [user?.id, contact?.id]
  );

	// Utility: deduplicate by id with stable order (oldest -> newest)
	// Backend returns messages in DESC order (newest first), so we reverse to show oldest first
	const dedupeAndSort = useCallback((list: Message[]): Message[] => {
		const byId = new Map<string, Message>();
		for (const m of list) {
			if (!byId.has(m.id)) byId.set(m.id, m);
		}
		return Array.from(byId.values()).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
	}, []);

	// --- Fetch logic ---
	const loadMessages = useCallback(async (page: number = 1, append: boolean = false) => {
		if (!contact?.id) { setMessages([]); setLoading(false); setHasLoadedOnce(true); return; }
		
		if (append) {
			setLoadingMore(true);
		} else {
			setLoading(true);
		}
		
		console.log('[chat] FETCH MESSAGES', { myUserId: user?.id, contactObj: contact, page, append });
		try {
			const result = await fetchMessages(contact.id, page, 50);
			console.log('[chat] FETCH RESULT', { count: result?.messages?.length, sample: result?.messages?.[0] });
			const newMessages = result.messages;
			
			if (append) {
				// When loading more (older messages), prepend to existing messages
				setMessages(prev => dedupeAndSort([...newMessages, ...prev]));
			} else {
				// Initial load or refresh - replace all messages
				setMessages(dedupeAndSort(newMessages));
			}
			
			setHasMoreMessages(result.pagination.hasMore);
			setCurrentPage(page);
			setHasLoadedOnce(true);
			setTimeout(() => {
				// Mark as read for incoming messages
				if (user && newMessages.length > 0) {
					newMessages.forEach((m) => {
						if (String(m.receiverId) === String(user.id) && !m.isRead && !markAsReadRef.current.has(m.id)) {
							markAsRead(m.id);
							markAsReadRef.current.add(m.id);
						}
					});
				}
			}, 0);
		} catch (e) {
			setHasLoadedOnce(true);
		} finally { 
			setLoading(false);
			setLoadingMore(false);
		}
	}, [contact?.id, user, dedupeAndSort]);

	const loadMoreMessages = useCallback(async () => {
		if (!hasMoreMessages || loadingMore) return;
		// Since backend returns newest first, "load more" means load older messages (higher page)
		await loadMessages(currentPage + 1, true);
	}, [hasMoreMessages, loadingMore, currentPage, loadMessages]);

	// Always fetch on thread open; hydrate from session cache first to avoid blank state
	useEffect(() => {
		setHasLoadedOnce(false);
		markAsReadRef.current.clear();
		setMessages([]); // Always clear, to ensure we trust only server next
		setLoading(true);
		if (!contact?.id || !roomId) { setMessages([]); setLoading(false); return; }
		loadMessages();
	}, [contact?.id, roomId, dedupeAndSort, loadMessages]);

	useEffect(() => {
		let mounted = true;
		(async () => {
			const s = await createSocket();
			if (!mounted || !s) return;
			setSocketInstance(s);
			if (s && roomId) {
				console.log('[chat] socket attempting join:', { roomId, myUserId: user?.id });
			}
		})();
		return () => { mounted = false; };
	}, []);

	useEffect(() => {
		if (!socketInstance || !roomId) return;
		socketInstance.emit('chat:join', { roomId });

		const onMessage = (msg: any) => {
			const mapped: Message = {
				id: String(msg.id),
				senderId: String(msg.senderId),
				receiverId: String(msg.receiverId),
				content: msg.messageText,
				timestamp: msg.sent_at,
				isRead: false,
				status: 'delivered',
			};
			setMessages((prev) => {
				// Prefer replacing a recent optimistic message from the same sender/content
				const nowMs = new Date(mapped.timestamp || Date.now()).getTime();
				const optimisticIndex = prev.findIndex(m =>
					m.id.startsWith('temp_') &&
					m.content === mapped.content &&
					m.senderId === mapped.senderId &&
					Math.abs(new Date(m.timestamp).getTime() - nowMs) < 60000
				);
				if (optimisticIndex !== -1) {
					const newMessages = [...prev];
					newMessages[optimisticIndex] = mapped;
					return dedupeAndSort(newMessages);
				}

				// If already have this id, ignore
				if (prev.some(m => m.id === mapped.id)) return prev;

				// Fallback: guard against duplicates by same content within short window
				const existsSimilar = prev.some(m =>
					m.content === mapped.content &&
					m.senderId === mapped.senderId &&
					Math.abs(new Date(m.timestamp).getTime() - nowMs) < 5000
				);
				if (existsSimilar) return prev;

				return dedupeAndSort([...prev, mapped]);
			});
			
			// Real-time update: emit refresh event for conversations list
			invalidateContactsCache();
			try {
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new Event('contacts:refresh'));
				}
				const RN = require('react-native');
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('contacts:refresh');
				}
			} catch {}
		};
		const onTyping = (data: { userId: string; isTyping: boolean; roomId: string }) => {
			if (data.roomId === roomId && data.userId === contact?.id) setIsTyping(data.isTyping);
		};
    const onRead = (data: { messageId: string; roomId: string }) => {
        setMessages((prev) => prev.map((m) => (m.id === data.messageId ? { ...m, isRead: true, status: 'read' } : m)));
        // Refresh conversations to update unread counts
        try {
            invalidateContactsCache();
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(new Event('contacts:refresh'));
            }
            // Native
            // @ts-ignore
            const RN = require('react-native');
            if (RN?.DeviceEventEmitter?.emit) {
                RN.DeviceEventEmitter.emit('contacts:refresh');
            }
        } catch {}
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
		// Update session cache whenever messages change for current room
		if (roomId) {
			// Avoid overwriting a non-empty cache with an empty list during initial mount
			if (messages.length === 0 && (sessionMessageCache.get(roomId)?.length || 0) > 0) {
				console.log('[CACHE][SKIP_EMPTY] roomId:', roomId);
			} else {
				sessionMessageCache.set(roomId, messages);
			}
			console.log('[CACHE][UPDATE] roomId:', roomId, 'size:', messages.length, 'first3:', messages.slice(0,3).map(m=>m.id));
		}
	}, [messages, roomId]);

	useEffect(() => { setHasLoadedOnce(false); }, [contact?.id]);

	useEffect(() => {
		// Listen for 'contacts:refresh' event to force fetch if chat is active
		function handleGlobalContactsRefresh() {
			// Only reload if there's an active chat (contact && user)
			if (contact?.id && user?.id) {
				console.log('[useChat] contacts:refresh event - refetching chat messages...');
				loadMessages();
			}
		}
		// RN/native
		let rnListener: any = undefined;
		try {
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.addListener) {
				rnListener = RN.DeviceEventEmitter.addListener('contacts:refresh', handleGlobalContactsRefresh);
			}
		} catch {}
		// Web
		if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
			window.addEventListener('contacts:refresh', handleGlobalContactsRefresh);
		}
		return () => {
			if (rnListener && rnListener.remove) rnListener.remove();
			if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
				window.removeEventListener('contacts:refresh', handleGlobalContactsRefresh);
			}
		};
	}, [contact?.id, user?.id, loadMessages]);

	const sendMessage = useCallback(() => {
		if (!newMessage.trim()) {
			return;
		}
		if (!socketInstance) {
			return;
		}
		if (!contact?.id) {
			return;
		}
		if (!user?.id) {
			return;
		}
		
		// Generate unique ID using timestamp + random number to avoid collisions
		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
		
		const optimistic: Message = {
			id: uniqueId,
			senderId: String(user.id),
			receiverId: String(contact.id),
			content: newMessage.trim(),
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
		};
		
		setMessages((prev) => [...prev, optimistic]);
		setNewMessage('');
		
		console.log('[chat] Sending message:', { roomId, myUserId: user?.id, receiverId: contact.id, content: newMessage.trim() });
		const emitData = { roomId, receiverId: contact.id, messageText: optimistic.content };
		socketInstance.emit('chat:message', emitData);
		
		// Invalidate contacts cache to refresh conversation list
		invalidateContactsCache();
		// Proactively notify UI to refresh contacts/conversations list immediately (web + native)
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// Native
			// Inline import to avoid web bundling issues
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch {}
		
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
    // Proactively refresh conversations list so unread badges clear immediately
    try {
        invalidateContactsCache();
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new Event('contacts:refresh'));
        }
        // Native
        // @ts-ignore
        const RN = require('react-native');
        if (RN?.DeviceEventEmitter?.emit) {
            RN.DeviceEventEmitter.emit('contacts:refresh');
        }
    } catch {}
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
		getInitials, 
		hasLoadedOnce 
	};
}


