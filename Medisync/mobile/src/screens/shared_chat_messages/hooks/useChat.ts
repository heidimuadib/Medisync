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
  const clearedUnreadRef = useRef<string | null>(null);

  // Stable room id for this chat (patient <-> doctor/staff)
  const roomId = useMemo(
    () => {
      const rid = (user?.id && contact?.id ? buildRoomId(user.id, contact.id) : '');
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
			// Don't set loading for initial load - let FlatList render progressively
			setLoading(false);
		}
		
		try {
			// Initial load: only fetch what's visible on screen (~20-25 messages)
			// Subsequent loads: fetch more for pagination
			const limit = append ? 50 : 25;
			const result = await fetchMessages(contact.id, page, limit);
			const newMessages = result.messages;
			
			const sortedMessages = dedupeAndSort(newMessages);
			
			if (append) {
				// When loading more (older messages), prepend to existing messages
				setMessages(prev => {
					const combined = dedupeAndSort([...newMessages, ...prev]);
					// Update session cache (keep last 100 messages max for performance)
					const cacheKey = roomId;
					const cacheLimit = 100;
					const toCache = combined.slice(-cacheLimit);
					sessionMessageCache.set(cacheKey, toCache);
					return combined;
				});
			} else {
				// Initial load or refresh - replace all messages
				setMessages(sortedMessages);
				// Update session cache (keep last 100 messages max for performance)
				const cacheKey = roomId;
				const cacheLimit = 100;
				const toCache = sortedMessages.slice(-cacheLimit);
				sessionMessageCache.set(cacheKey, toCache);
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
		clearedUnreadRef.current = null;
		
		if (!contact?.id || !roomId) { 
			setMessages([]); 
			setLoading(false); 
			setHasLoadedOnce(true);
			return; 
		}
		
		// Show cached messages immediately if available (for instant display)
		const cacheKey = roomId;
		const cached = sessionMessageCache.get(cacheKey);
		if (cached && cached.length > 0) {
			// Show last 25 messages from cache immediately
			const recentCached = cached.slice(-25);
			setMessages(recentCached);
			setHasLoadedOnce(true);
		} else {
			setMessages([]);
		}
		
		// Load fresh messages in background (only what's visible)
		loadMessages();
	}, [contact?.id, roomId, dedupeAndSort, loadMessages]);

	// When messages become empty (all deleted), update contacts list to clear lastMessage
	useEffect(() => {
		// Only trigger if we've loaded once, have no messages, and have a contact
		// Also check that we're not in initial loading state
		if (hasLoadedOnce && !loading && messages.length === 0 && contact?.id) {
			// Clear lastMessage for this contact in the conversation list
			try {
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new CustomEvent('chat:messages_cleared', { detail: { contactId: contact.id } }));
				}
				// @ts-ignore
				const RN = require('react-native');
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('chat:messages_cleared', { contactId: contact.id });
				}
				// Also trigger a silent refresh to get updated data from backend
				invalidateContactsCache();
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new Event('contacts:refresh'));
				}
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('contacts:refresh');
				}
			} catch {}
		}
	}, [hasLoadedOnce, loading, messages.length, contact?.id]);
	
	// Mark all unread messages as read when chat opens and messages are loaded
	// This effect is moved after markAsRead is defined to avoid initialization error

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
		socketInstance.emit('chat:join', { roomId });

		const onMessage = (msg: any) => {
			// Ensure we have a valid timestamp - use sent_at, timestamp, or current time as fallback
			const msgTimestamp = msg.sent_at || msg.timestamp || new Date().toISOString();
			const mapped: Message = {
				id: String(msg.id),
				senderId: String(msg.senderId),
				receiverId: String(msg.receiverId),
				content: msg.messageText,
				timestamp: msgTimestamp,
				isRead: false,
				status: 'delivered',
				senderName: msg.senderName || msg.sender_name,
				senderAvatar: msg.senderAvatar || msg.sender_avatar,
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
				// Skip cache update
			} else {
				sessionMessageCache.set(roomId, messages);
			}
		}
	}, [messages, roomId]);

	useEffect(() => { setHasLoadedOnce(false); }, [contact?.id]);

	useEffect(() => {
		// Listen for 'contacts:refresh' event to force fetch if chat is active
		function handleGlobalContactsRefresh() {
			// Only reload if there's an active chat (contact && user)
			if (contact?.id && user?.id) {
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

	// Mark all unread messages as read when chat opens and messages are loaded
	useEffect(() => {
		if (!hasLoadedOnce || !socketInstance || !contact?.id || !user?.id || messages.length === 0) {
			return;
		}
		
		// Only clear once per contact
		if (clearedUnreadRef.current === contact.id) {
			return;
		}
		
		// Get all unread messages for this conversation
		const unreadMessages = messages.filter(m => 
			String(m.receiverId) === String(user.id) && 
			!m.isRead && 
			!markAsReadRef.current.has(m.id)
		);
		
		// Mark each unread message as read
		unreadMessages.forEach(m => {
			markAsRead(m.id);
			markAsReadRef.current.add(m.id);
		});
		
		// Clear unread count for this contact immediately (even if no unread messages, to sync state)
		clearedUnreadRef.current = contact.id;
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new CustomEvent('chat:opened', { detail: { contactId: contact.id } }));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('chat:opened', { contactId: contact.id });
			}
		} catch {}
	}, [hasLoadedOnce, messages, socketInstance, contact?.id, user?.id, markAsRead]);

	const formatTime = (t: string | number | null | undefined) => {
		// Handle empty, null, undefined, or invalid values
		if (!t || t === '0' || t === '' || t === 'null' || t === 'undefined' || t === 0) {
			return '';
		}
		
		// Convert to string if it's a number
		const timestampStr = typeof t === 'number' ? String(t) : t;
		let msgTime: Date;
		
		// Handle if it's a numeric string (timestamp in milliseconds or seconds)
		if (!isNaN(Number(timestampStr)) && !isNaN(parseFloat(timestampStr))) {
			const numValue = Number(timestampStr);
			// If it's a very small number (like 0), it's invalid
			if (numValue === 0 || numValue < 1000000000) {
				return '';
			}
			// If it's in seconds, convert to milliseconds
			const timestamp = numValue < 1000000000000 ? numValue * 1000 : numValue;
			msgTime = new Date(timestamp);
			if (isNaN(msgTime.getTime())) {
				return '';
			}
		} else {
			try {
				msgTime = new Date(timestampStr);
				// Check if date is valid
				if (isNaN(msgTime.getTime())) {
					return '';
				}
			} catch (error) {
				return '';
			}
		}
		
		// Check if message is from today
		const today = new Date();
		const isToday = msgTime.toDateString() === today.toDateString();
		
		if (isToday) {
			// Show time for today's messages (e.g., "4:00 PM")
			const hours = msgTime.getHours();
			const minutes = msgTime.getMinutes();
			if (isNaN(hours) || isNaN(minutes)) {
				return '';
			}
			const ampm = hours >= 12 ? 'PM' : 'AM';
			const displayHours = hours % 12 || 12;
			const displayMinutes = minutes.toString().padStart(2, '0');
			return `${displayHours}:${displayMinutes} ${ampm}`;
		} else {
			// Show date for messages from other days (e.g., "Nov 6")
			const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
			const month = months[msgTime.getMonth()];
			const day = msgTime.getDate();
			return `${month} ${day}`;
		}
	};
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


