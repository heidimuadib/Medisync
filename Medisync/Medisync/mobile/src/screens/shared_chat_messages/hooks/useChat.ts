import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Contact, Message } from '../types/chat.types';
import { buildRoomId, createSocket, fetchMessages, getCachedMessages, invalidateMessagesCache } from '../services/chat.service';
import { invalidateContactsCache } from '../services/contacts.service';
import { useAuth } from '../../../context/AuthContext';

interface Staff {
	id: string;
	first_name: string;
	last_name: string;
	email: string;
	specialization?: string;
}

// Module-level session cache so it persists across unmounts/remounts
const sessionMessageCache: Map<string, Message[]> = new Map<string, Message[]>();

export function useChat(contact: Contact | null, selectedStaff?: Staff | null) {
	const { user } = useAuth();
	const [messages, setMessages] = useState<Message[]>([]);
	const [newMessage, setNewMessage] = useState<string>('');
	const [loading, setLoading] = useState<boolean>(true);
	const [loadingMore, setLoadingMore] = useState<boolean>(false);
	const [hasMoreMessages, setHasMoreMessages] = useState<boolean>(true);
	const [currentPage, setCurrentPage] = useState<number>(1);
	const [isTyping, setIsTyping] = useState<boolean>(false);
	const [isEditing, setIsEditing] = useState<boolean>(false);
	const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
	const [socketInstance, setSocketInstance] = useState<any>(null);
	const typingTimeoutRef = useRef<any>(null);
	const messagesEndRef = useRef<any>(null);
	const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
	const markAsReadRef = useRef<Set<string>>(new Set());
	const clearedUnreadRef = useRef<string | null>(null);
	const socketInstanceRef = useRef<any>(null);
	const currentRoomIdRef = useRef<string>('');

	// Stable room id for this chat (patient <-> doctor/staff)
	// For doctors with selectedStaff, use staff's room to share read receipts
	// For doctors sending via staff, the room should still be between doctor and patient
	// The staff context is just for routing/filtering purposes
	// FIXED: Patients should ALWAYS use their own user.id, not selectedStaff (which doesn't exist for patients)
	const actualSenderId = useMemo(() => {
		if (user?.role === 'DOCTOR' && contact?.role === 'PATIENT' && selectedStaff) {
			return selectedStaff.id;
		}
		return user?.id;
	}, [user?.role, contact?.role, selectedStaff?.id, user?.id]);

	const roomId = useMemo(
		() => {
			const rid = (actualSenderId && contact?.id ? buildRoomId(actualSenderId, contact.id) : '');
			return rid;
		},
		[actualSenderId, contact?.id]
	);

	// Keep currentRoomIdRef in sync
	useEffect(() => {
		currentRoomIdRef.current = roomId;
	}, [roomId]);

	// Emit 'chat:opened' event whenever the contact changes so the conversation list
	// can clear unread counts immediately.
	useEffect(() => {
		if (contact?.id) {
			const data = { contactId: String(contact.id) };
			const emit = (name: string, payload: any) => {
				// Web
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new CustomEvent(name, { detail: payload }));
				}
				// Native
				try {
					const RN = require('react-native');
					if (RN?.DeviceEventEmitter?.emit) {
						RN.DeviceEventEmitter.emit(name, payload);
					}
				} catch (e) {}
			};

			emit('chat:opened', data);
			
			// Cleanup: emit closed when unmounting or switching chats
			return () => {
				emit('chat:closed', data);
			};
		}
	}, [contact?.id]);

	// Utility: deduplicate by id with stable order (oldest -> newest)
	// Backend returns messages in DESC order (newest first), so we reverse to show oldest first
	const dedupeAndSort = useCallback((list: Message[]): Message[] => {
		const byId = new Map<string, Message>();
		const seenContent = new Set<string>();

		// First pass: Index all permanent messages and track their identity markers (content/urls)
		for (const m of list) {
			if (!m.id.startsWith('temp_')) {
				byId.set(m.id, m);
				const marker = m.audioUrl || m.imageUrl || m.videoUrl || m.fileUrl || m.content;
				if (marker) seenContent.add(marker);
			}
		}

		// Second pass: Add temporary messages only if their content hasn't been "claimed" by a permanent one
		for (const m of list) {
			if (m.id.startsWith('temp_')) {
				const marker = m.audioUrl || m.imageUrl || m.videoUrl || m.fileUrl || m.content;
				if (!marker || !seenContent.has(marker)) {
					// Also ensure we don't have multiple temp messages for the same thing
					if (marker) seenContent.add(marker);
					byId.set(m.id, m);
				}
			}
		}

		return Array.from(byId.values()).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
	}, []);

	// Keep socketInstanceRef up to date so markAsRead always uses the latest socket
	useEffect(() => {
		socketInstanceRef.current = socketInstance;
	}, [socketInstance]);

	// Mark message as read – uses ref so it never has a stale socket
	const markAsRead = useCallback((messageId: string) => {
		const sock = socketInstanceRef.current;
		if (!sock) {
			console.warn('⚠️ markAsRead: socket not ready yet for message', messageId);
			return;
		}
		console.log('📖 markAsRead: emitting chat:read', { messageId, roomId });
		sock.emit('chat:read', { messageId, roomId });
	}, [roomId]);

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
			// Pass selectedStaff.id if doctor is viewing messages via staff
			// NEW: If the user IS staff, they also need to pass their own ID as the staffId filter
			// to include messages sent by doctors via them.
			const staffId = user?.role === 'DOCTOR'
				? selectedStaff?.id
				: (user?.role === 'STAFF' ? user?.id : undefined);

			const result = await fetchMessages(contact.id, page, limit, staffId);
			const contactIdStr = contact ? String(contact.id) : '';
			const newMessages = result.messages.map((m) => {
				// Fallback: derive audioUrl if backend returns audio path under different keys or inside content
				const contentString = typeof m.content === 'string' ? m.content : '';
				const audioFromContent = (() => {
					const match = contentString.match(/(\/uploads\/chat-audio\/[^\s]+)/);
					return match ? match[1] : undefined;
				})();

				const mapped: Message = {
					...m,
					audioUrl: m.audioUrl || (m as any).audio_url || (m as any).audio || audioFromContent,
					videoUrl: m.videoUrl || (m as any).video_url,
					imageUrl: m.imageUrl || (m as any).image_url,
					fileUrl: m.fileUrl || (m as any).file_url,
					fileName: m.fileName || (m as any).file_name,
				};

				if (
					user?.role === 'STAFF' &&
					m.sentViaStaffId &&
					String(m.sentViaStaffId) === String(user.id) &&
					contact?.id
				) {
					const senderIdStr = String(m.senderId);
					if (senderIdStr === contactIdStr) {
						mapped.receiverId = String(user.id);
					} else if (senderIdStr !== String(user.id)) {
						mapped.receiverId = contactIdStr;
					}
				}
				// Fallback: if receiverId missing from API, assume the other party in this chat
				if (!mapped.receiverId && contactIdStr) {
					mapped.receiverId = contactIdStr;
				}
				return mapped;
			});


			const sortedMessages = dedupeAndSort(newMessages);
			
			// Initial load: replace or append messages
			// Note: Filter is now handled in UI layer for "gray out" effect

			if (append) {
				// When loading more (older messages), prepend to existing messages
				setMessages(prev => {
					// GUARD: Only update if the roomId hasn't changed since request started
					if (roomId !== currentRoomIdRef.current) return prev;
					
					const combined = dedupeAndSort([...sortedMessages, ...prev]);
					// Update session cache (keep last 100 messages max for performance)
					const cacheKey = roomId;
					const cacheLimit = 100;
					const toCache = combined.slice(-cacheLimit);
					sessionMessageCache.set(cacheKey, toCache);
					return combined;
				});
			} else {
			// Initial load or refresh - merge with current to avoid losing optimistic messages
			setMessages(prev => {
				// GUARD: Only update if the roomId hasn't changed since request started
				if (roomId !== currentRoomIdRef.current) return prev;
				
				const combined = dedupeAndSort([...sortedMessages, ...prev]);
				
				// Update session cache
				const cacheKey = roomId;
				const cacheLimit = 100;
				const toCache = combined.slice(-cacheLimit);
				sessionMessageCache.set(cacheKey, toCache);
				
				return combined;
			});
			}

			// Mark as read after load if still on same chat
			if (roomId === currentRoomIdRef.current) {
				setHasMoreMessages(result.pagination.hasMore);
				setCurrentPage(page);
				setHasLoadedOnce(true);
			}

			setTimeout(() => {
				// Mark as read for incoming messages
				if (user && newMessages.length > 0) {
					newMessages.forEach((m) => {
						const senderIdStr = String(m.senderId);
						const currentUserIdStr = String(user.id);
						const isLoggedAsTeam = user.role === 'DOCTOR' || user.role === 'STAFF';
						const mAny = m as any;
						const senderRole = (mAny.senderRole || mAny.sender_role || '').toUpperCase();
						const isSentByTeam = senderRole === 'DOCTOR' || senderRole === 'STAFF';
						
						// It's incoming if:
						// 1. I didn't send it.
						// 2. I'm a Patient and it came from a Doctor/Staff.
						// 3. I'm Team and it came from a Patient.
						const isIncoming = senderIdStr !== currentUserIdStr && (
							(user.role === 'PATIENT' && isSentByTeam) ||
							(isLoggedAsTeam && senderRole === 'PATIENT') ||
							(isLoggedAsTeam && isSentByTeam && senderIdStr !== currentUserIdStr) // Team-to-team
						);

						if (isIncoming && !m.isRead && !markAsReadRef.current.has(m.id)) {
							markAsRead(m.id);
							markAsReadRef.current.add(m.id);
						}
					});
				}
			}, 300);
		} catch (error) {
			console.error('Error loading messages:', error);
		} finally {
			setLoadingMore(false);
			setLoading(false);
		}
	}, [contact?.id, roomId, dedupeAndSort, user?.id, user?.role, selectedStaff?.id, markAsRead]);

	const loadMoreMessages = useCallback(async () => {
		if (!hasMoreMessages || loadingMore) return;
		// Since backend returns newest first, "load more" means load older messages (higher page)
		await loadMessages(currentPage + 1, true);
	}, [hasMoreMessages, loadingMore, currentPage, loadMessages]);

	useEffect(() => {
		if (!contact?.id || !roomId) return;

		// CRITICAL: Clear messages state and session cache whenever contact or room changes.
		// This prevents "UI leakage" where old messages from a previous chat briefly show for a new contact.
		setMessages([]);
		if (roomId) sessionMessageCache.delete(roomId);
		setHasLoadedOnce(false);

		// Force a refresh of the contacts list to update tallies and metadata
		invalidateContactsCache();

		// Hydrate from cache if available and if we don't have a staff filter
		// We don't use cache when staff is selected to always get fresh data
		const hydrateAndLoad = async () => {
			if (!selectedStaff) {
				const memCached = sessionMessageCache.get(roomId) || [];
				if (memCached.length > 0) {
					setMessages(memCached);
					setHasLoadedOnce(true);
				} else {
					// Try persistent disk cache
					const diskCached = await getCachedMessages(contact.id, 1, 25, undefined);
					if (diskCached && diskCached.messages && diskCached.messages.length > 0) {
						// Only set if we haven't loaded network messages yet
						setMessages(prev => prev.length === 0 ? dedupeAndSort(diskCached.messages) : prev);
						sessionMessageCache.set(roomId, dedupeAndSort(diskCached.messages));
						setHasLoadedOnce(true);
					}
				}
			}

			// Then fetch fresh messages
			loadMessages(1);
		};
		hydrateAndLoad();

		// Mark any unread messages as read
		if (user && contact) {
			markAsReadRef.current = new Set(); // Reset the set of marked messages

			// Emit chat:opened event to clear unread counts immediately in UI
			const contactId = String(contact.id);
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new CustomEvent('chat:opened', { detail: { contactId } }));
			}
			try {
				// @ts-ignore
				const RN = require('react-native');
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('chat:opened', { contactId });
				}
			} catch (e) { }
		}

		// Set up socket connection
		const setupSocket = async () => {
			const socket = await createSocket();
			setSocketInstance(socket);
		};
		setupSocket();

		return () => {
			// Cleanup will be handled in the socket useEffect
		};
	}, [contact?.id, roomId, loadMessages, user?.id, user?.role, selectedStaff?.id, dedupeAndSort]);

	// 🔑 FIX: When socket first connects, mark all currently-loaded unread messages as read.
	// This covers the race condition where loadMessages finishes BEFORE the socket connects.
	useEffect(() => {
		if (!socketInstance || !roomId || !user || messages.length === 0) return;
		// Small delay to ensure socket has joined the room
		const timer = setTimeout(() => {
			let markedCount = 0;
			messages.forEach((m) => {
				const senderIdStr = String(m.senderId);
				const currentUserIdStr = String(user.id);
				if (senderIdStr !== currentUserIdStr && !m.isRead && !markAsReadRef.current.has(m.id)) {
					console.log('📖 [socket-ready] Marking message as read:', m.id);
					socketInstance.emit('chat:read', { messageId: m.id, roomId });
					markAsReadRef.current.add(m.id);
					markedCount++;
				}
			});
			if (markedCount > 0) {
				console.log(`📖 [socket-ready] Marked ${markedCount} messages as read`);
			}
		}, 500);
		return () => clearTimeout(timer);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [socketInstance, roomId]);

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
			} catch { }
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

		// Also join user-specific room to receive messages where doctor is a recipient
		if (user?.id) {
			socketInstance.emit('join', { room: `user:${user.id}` });
		}

		const onMessage = (msg: any) => {
			// GUARD: Only process messages if the roomId matches the one this effect is for
			if (roomId !== currentRoomIdRef.current) return;

			// Filter messages by staff when doctor is viewing
			if (user?.role === 'DOCTOR' && selectedStaff) {
				const msgStaffId = msg.sentViaStaffId || msg.sent_via_staff_id;
				const isStaffMessage = msg.senderId === selectedStaff.id;
				const isViaStaff = msgStaffId === selectedStaff.id;

				// For patient → staff messages: check if receiverId matches selected staff
				const isPatientToStaff = msg.receiverId === selectedStaff.id && msg.senderId === contact?.id;

				// For DOCTOR → patient messages via staff:
				const isDoctorViaStaff = msg.senderId === user.id && msgStaffId === selectedStaff.id;

				// Show message if:
				// 1. Staff sent the message, OR
				// 2. Message was sent via staff, OR
				// 3. Patient sent to this staff member directly, OR
				// 4. Doctor sent it via this staff member
				if (!isStaffMessage && !isViaStaff && !isPatientToStaff && !isDoctorViaStaff) {
					return;
				}
			}

			// Extract audio path from content if backend stuffed it into text (fallback)
			const contentString = typeof msg.content === 'string' ? msg.content : '';
			const audioFromContent = (() => {
				const match = contentString.match(/(\/uploads\/chat-audio\/[^\s]+)/);
				return match ? match[1] : undefined;
			})();

			// Map incoming message into local shape
			const mapped: Message = {
				id: String(msg.id),
				senderId: String(msg.senderId || msg.sender_id),
				receiverId: String(msg.receiverId || msg.receiver_id || contact?.id || ''),
				sentViaStaffId: msg.sentViaStaffId || msg.sent_via_staff_id,
				content: msg.content || msg.messageText || '',
				imageUrl: msg.imageUrl || msg.image_url,
				videoUrl: msg.videoUrl || msg.video_url,
				fileUrl: msg.fileUrl || msg.file_url,
				fileName: msg.fileName || msg.file_name,
				audioUrl: msg.audioUrl || msg.audio_url || msg.audio || audioFromContent,
				duration: msg.duration,
				timestamp: msg.created_at || msg.timestamp || new Date().toISOString(),
				isRead: false,
				status: 'delivered',
				senderName: msg.senderName || msg.sender_name,
				senderAvatar: msg.senderAvatar || msg.sender_avatar,
				recipientRole: msg.recipient_role,
				senderRole: (msg.senderRole || msg.sender_role || msg.sender_role_raw || '').toUpperCase(),
			};

			setMessages(prev => {
				const nowMs = Date.now();
				// First try to reconcile an optimistic "sending" message that matches this payload
				const optimisticIndex = prev.findIndex(m => {
					// Must be our sending message within a reasonable time window
					if (m.status !== 'sending' || m.senderId !== mapped.senderId) return false;
					if (Math.abs(new Date(m.timestamp).getTime() - nowMs) > 60 * 1000) return false;

					// Match by content
					if (mapped.content && m.content === mapped.content) return true;

					// Match by media (matching last component of filename since temp URI != final URL)
					const tempFile = (m.audioUrl || m.imageUrl || m.videoUrl || m.fileUrl || '').split('/').pop() || 'temp1';
					const finalFile = (mapped.audioUrl || mapped.imageUrl || mapped.videoUrl || mapped.fileUrl || '').split('/').pop() || 'final1';
					
					if (finalFile && tempFile && finalFile.includes(tempFile)) return true;
					if (finalFile && tempFile && tempFile.includes(finalFile)) return true;

					return false;
				});
				if (optimisticIndex !== -1) {
					const newMessages = [...prev];
					newMessages[optimisticIndex] = { ...mapped, status: 'delivered' };
					return dedupeAndSort(newMessages);
				}

				// avoid duplicates by id
				const exists = prev.some(m => m.id === mapped.id);
				if (exists) return prev;

				// Fallback: guard against accidental duplicates of same content/media within a short window
				const existsSimilar = prev.some(m =>
					m.senderId === mapped.senderId &&
					m.content === mapped.content &&
					m.imageUrl === mapped.imageUrl &&
					m.fileUrl === mapped.fileUrl &&
					m.audioUrl === mapped.audioUrl &&
					Math.abs(new Date(m.timestamp).getTime() - nowMs) < 5000
				);
				if (existsSimilar) return prev;

				// 🚀 Mark incoming real-time message as read immediately if we're active receiver
				const isIncoming = user && String(mapped.senderId) !== String(user.id);
				if (isIncoming && !markAsReadRef.current.has(mapped.id)) {
					markAsRead(mapped.id);
					markAsReadRef.current.add(mapped.id);
				}

				return dedupeAndSort([...prev, mapped]);
			});
		};
		const onTyping = (data: { userId: string; isTyping: boolean; roomId: string }) => {
			if (data.roomId === roomId && data.userId === contact?.id) setIsTyping(data.isTyping);
		};
		const onRead = (data: { messageId?: string; roomId: string }) => {
			if (data.roomId !== roomId) return;

			setMessages((prev) => {
				const updated = prev.map((m) => {
					// 💡 If messageId is provided, mark specific message.
					// 💡 If messageId is MISSING, mark ALL messages in this room as read.
					if (!data.messageId || m.id === data.messageId) {
						return { ...m, isRead: true, status: 'read' as const };
					}
					return m;
				});
				return updated;
			});

			// Refresh conversations to update unread counts in real-time
			try {
				invalidateContactsCache();

				// Force immediate refresh of conversation list
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new Event('contacts:refresh'));
				}
				// @ts-ignore
				const RN = require('react-native');
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('contacts:refresh');
				}
			} catch (error) {
				console.error('Error refreshing contacts:', error);
			}
		};

		const onEdited = (data: { messageId: string; content: string }) => {
			setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, content: data.content, isEdited: true } : m));
		};

		const onDeleted = (data: { messageId: string; everyone: boolean }) => {
			setMessages(prev => {
				const filtered = prev.filter(m => m.id !== data.messageId);
				// Update session cache to remove the deleted message
				if (roomId) sessionMessageCache.set(roomId, filtered);
				// 💡 Also invalidate disk cache so we don't see "silhouettes" of deleted messages
				if (contact?.id) invalidateMessagesCache(String(contact.id));
				return filtered;
			});
			// Invalidate contacts list so the "last message" updates if it was the one deleted
			try {
				invalidateContactsCache();
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new Event('contacts:refresh'));
				}
			} catch {}
		};

		socketInstance.on('chat:message', onMessage);
		socketInstance.on('chat:typing', onTyping);
		socketInstance.on('chat:read_receipt', onRead);
		socketInstance.on('chat:edited', onEdited);
		socketInstance.on('chat:deleted', onDeleted);

		return () => {
			socketInstance.off('chat:message', onMessage);
			socketInstance.off('chat:typing', onTyping);
			socketInstance.off('chat:read_receipt', onRead);
			socketInstance.off('chat:edited', onEdited);
			socketInstance.off('chat:deleted', onDeleted);
			socketInstance.emit('chat:leave', { roomId });
			if (user?.id) {
				socketInstance.emit('leave', { room: `user:${user.id}` });
			}

			// Automatically clear active chat state globally when leaving the chat
			try {
				if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
					window.dispatchEvent(new CustomEvent('chat:closed', { detail: { contactId: contact?.id } }));
				}
				// @ts-ignore
				const RN = require('react-native');
				if (RN?.DeviceEventEmitter?.emit) {
					RN.DeviceEventEmitter.emit('chat:closed', { contactId: contact?.id });
				}
			} catch { }
		};
	}, [socketInstance, roomId, contact?.id, user?.role, selectedStaff?.id]);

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
			// Only reload if there's an active chat (contact && actual sender)
			if (contact?.id && actualSenderId) {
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
		} catch { }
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
	}, [contact?.id, actualSenderId, loadMessages]);

	const sendMessage = useCallback(() => {
		if (!newMessage.trim()) {
			console.log('⚠️ sendMessage: empty message');
			return;
		}
		if (!socketInstance) {
			console.error('❌ sendMessage: socketInstance is null');
			return;
		}
		if (!socketInstance.connected) {
			console.warn('⚠️ sendMessage: socket is not connected, attempting to send anyway');
		}
		if (!contact?.id) {
			console.error('❌ sendMessage: contact.id is null');
			return;
		}
		if (!user?.id) {
			console.error('❌ sendMessage: user.id is null');
			return;
		}

		console.log('🔵 sendMessage: preparing to send', {
			content: newMessage.trim(),
			contactId: contact.id,
			senderId: user.id,
			roomId
		});


		// Generate unique ID using timestamp + random number to avoid collisions
		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

		// The actual sender is the logged in person (doctor or staff)
		const currentUserId = user.id;
		const currentUserRole = (user.role || '').toUpperCase();

		const optimistic: Message = {
			id: uniqueId,
			senderId: String(currentUserId),
			receiverId: String(contact.id),
			content: newMessage.trim(),
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
			senderRole: currentUserRole, // NEW: Include role for layout logic
		};

		setMessages((prev) => [...prev, optimistic]);
		setNewMessage('');

		// Include staff information for doctor messaging via staff (clean structure)
		const emitData = {
			roomId,
			receiverId: contact.id,
			messageText: optimistic.content,
			senderId: currentUserId,
			senderRole: currentUserRole, // NEW: Include role for real-time recipients
			// Clean structure - only sent_via_staff_id
			sentViaStaffId: selectedStaff?.id || undefined,
			sent_via_staff_id: selectedStaff?.id || undefined,
		};

		console.log('📡 sendMessage: emitting chat:message', emitData);
		socketInstance.emit('chat:message', emitData);
		
		// Invalidate contacts cache immediately so when we go back to list it's fresh
		invalidateContactsCache();
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch { }

		setTimeout(() => setMessages(prev => prev.map(m => {
			if (m.id === optimistic.id && m.status === 'sending') {
				console.log('❌ sendMessage: timeout, marking as failed', m.id);
				return { ...m, status: 'failed' };
			}
			return m;
		})), 10000);
	}, [newMessage, socketInstance, contact?.id, user?.id, user?.role, actualSenderId, roomId, selectedStaff]);

	const sendImage = useCallback((imageUrl: string) => {
		if (!socketInstance) {
			console.error('❌ sendImage: socketInstance is null');
			return;
		}
		if (!contact?.id) {
			console.error('❌ sendImage: contact.id is null');
			return;
		}
		if (!user?.id) {
			console.error('❌ sendImage: user.id is null');
			return;
		}

		console.log('🔵 sendImage: preparing to send', {
			imageUrl,
			contactId: contact.id,
			senderId: user.id,
			roomId
		});

		// Generate unique ID using timestamp + random number to avoid collisions
		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

		const currentUserId = user.id;
		const currentUserRole = (user.role || '').toUpperCase();

		const optimistic: Message = {
			id: uniqueId,
			senderId: String(currentUserId),
			receiverId: String(contact.id),
			content: '',
			imageUrl: imageUrl,
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
			senderRole: currentUserRole,
		};

		setMessages((prev) => [...prev, optimistic]);

		// Include staff information for doctor messaging via staff (clean structure)
		const emitData = {
			roomId,
			receiverId: contact.id,
			imageUrl: imageUrl,
			senderId: currentUserId,
			senderRole: currentUserRole,
			// Clean structure - only sent_via_staff_id
			sentViaStaffId: selectedStaff?.id || undefined,
			sent_via_staff_id: selectedStaff?.id || undefined,
		};

		console.log('📡 sendImage: emitting chat:message', emitData);
		socketInstance.emit('chat:message', emitData);
		
		invalidateContactsCache();
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch { }

		setTimeout(() => setMessages(prev => prev.map(m => {
			if (m.id === optimistic.id && m.status === 'sending') {
				console.log('❌ sendImage: timeout, marking as failed', m.id);
				return { ...m, status: 'failed' };
			}
			return m;
		})), 10000);
	}, [socketInstance, contact?.id, user?.id, user?.role, actualSenderId, roomId, selectedStaff]);

	const sendFile = useCallback((fileUrl: string, fileName: string) => {
		if (!socketInstance) {
			console.error('❌ sendFile: socketInstance is null');
			return;
		}
		if (!contact?.id) {
			console.error('❌ sendFile: contact.id is null');
			return;
		}
		if (!user?.id) {
			console.error('❌ sendFile: user.id is null');
			return;
		}

		console.log('🔵 sendFile: preparing to send', {
			fileUrl,
			fileName,
			contactId: contact.id,
			senderId: user.id,
			roomId
		});

		// Generate unique ID using timestamp + random number to avoid collisions
		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

		const currentUserId = user.id;
		const currentUserRole = (user.role || '').toUpperCase();

		const optimistic: Message = {
			id: uniqueId,
			senderId: String(currentUserId),
			receiverId: String(contact.id),
			content: '',
			fileUrl,
			fileName,
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
			senderRole: currentUserRole,
		};

		setMessages((prev) => [...prev, optimistic]);

		// Include staff information for doctor messaging via staff
		const emitData = {
			roomId,
			receiverId: contact.id,
			fileUrl,
			fileName,
			senderId: currentUserId,
			senderRole: currentUserRole,
			sentViaStaffId: selectedStaff?.id || undefined,
			sent_via_staff_id: selectedStaff?.id || undefined,
		};

		console.log('📡 sendFile: emitting chat:message', emitData);

		socketInstance.emit('chat:message', emitData);
		
		invalidateContactsCache();
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch { }

		setTimeout(() => setMessages(prev => prev.map(m => {
			if (m.id === optimistic.id && m.status === 'sending') {
				console.log('❌ sendFile: timeout, marking as failed', m.id);
				return { ...m, status: 'failed' };
			}
			return m;
		})), 10000);
	}, [socketInstance, contact?.id, user?.id, user?.role, actualSenderId, roomId, selectedStaff]);

	const sendAudio = useCallback((audioUrl: string, duration: number) => {
		if (!socketInstance) {
			console.error('❌ sendAudio: socketInstance is null');
			return;
		}
		if (!contact?.id) {
			console.error('❌ sendAudio: contact.id is null');
			return;
		}
		if (!user?.id) {
			console.error('❌ sendAudio: user.id is null');
			return;
		}

		console.log('🔵 sendAudio: preparing to send', {
			audioUrl,
			duration,
			contactId: contact.id,
			senderId: user.id,
			roomId
		});

		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

		const currentUserId = user.id;
		const currentUserRole = (user.role || '').toUpperCase();

		const optimistic: Message = {
			id: uniqueId,
			senderId: String(currentUserId),
			receiverId: String(contact.id),
			content: '',
			audioUrl,
			duration: Number(duration) || undefined,
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
			senderRole: currentUserRole,
		};

		setMessages((prev) => [...prev, optimistic]);

		const emitData = {
			roomId,
			receiverId: contact.id,
			audioUrl,
			audio_url: audioUrl,
			duration: Number(duration) || undefined,
			senderId: currentUserId,
			senderRole: currentUserRole,
			sentViaStaffId: selectedStaff?.id || undefined,
			sent_via_staff_id: selectedStaff?.id || undefined,
		};

		console.log('📡 sendAudio: emitting chat:message', emitData);
		socketInstance.emit('chat:message', emitData);
		
		invalidateContactsCache();
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch { }

		setTimeout(() => setMessages(prev => prev.map(m => {
			const lastSegment = audioUrl ? audioUrl.split('/').pop() : '';
			if (m.id === optimistic.id && m.status === 'sending' && lastSegment && m.audioUrl?.endsWith(lastSegment)) {
				console.log('❌ sendAudio: timeout, marking as failed', m.id);
				return { ...m, status: 'failed' };
			}
			return m;
		})), 10000);
	}, [socketInstance, contact?.id, user?.id, user?.role, actualSenderId, roomId, selectedStaff]);

	const sendVideo = useCallback((videoUrl: string) => {
		if (!socketInstance) {
			console.error('❌ sendVideo: socketInstance is null');
			return;
		}
		if (!contact?.id) {
			console.error('❌ sendVideo: contact.id is null');
			return;
		}
		if (!user?.id) {
			console.error('❌ sendVideo: user.id is null');
			return;
		}

		console.log('🔵 sendVideo: preparing to send', {
			videoUrl,
			contactId: contact.id,
			senderId: user.id,
			roomId
		});

		const uniqueId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

		const currentUserId = user.id;
		const currentUserRole = (user.role || '').toUpperCase();

		const optimistic: Message = {
			id: uniqueId,
			senderId: String(currentUserId),
			receiverId: String(contact.id),
			content: '',
			videoUrl: videoUrl,
			timestamp: new Date().toISOString(),
			isRead: false,
			status: 'sending',
			senderRole: currentUserRole,
		};

		setMessages((prev) => [...prev, optimistic]);

		const emitData = {
			roomId,
			receiverId: contact.id,
			videoUrl: videoUrl,
			video_url: videoUrl,
			senderId: currentUserId,
			senderRole: currentUserRole,
			sentViaStaffId: selectedStaff?.id || undefined,
			sent_via_staff_id: selectedStaff?.id || undefined,
		};

		console.log('📡 sendVideo: emitting chat:message', emitData);
		socketInstance.emit('chat:message', emitData);
		
		invalidateContactsCache();
		try {
			if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
				window.dispatchEvent(new Event('contacts:refresh'));
			}
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.emit) {
				RN.DeviceEventEmitter.emit('contacts:refresh');
			}
		} catch { }

		setTimeout(() => setMessages(prev => prev.map(m => {
			if (m.id === optimistic.id && (m.status === 'sending' || m.status === 'failed')) {
				console.log('❌ sendVideo: timeout/check, status:', m.id, m.status);
				if (m.status === 'sending') return { ...m, status: 'failed' };
			}
			return m;
		})), 10000);
	}, [socketInstance, contact?.id, user?.id, user?.role, actualSenderId, roomId, selectedStaff]);

	const handleTyping = useCallback(() => {
		if (!socketInstance || !contact?.id || !actualSenderId) return;
		socketInstance.emit('chat:typing', { roomId, isTyping: true, userId: actualSenderId });
		if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
		typingTimeoutRef.current = setTimeout(() => socketInstance.emit('chat:typing', { roomId, isTyping: false, userId: actualSenderId }), 1000);
	}, [socketInstance, contact?.id, actualSenderId, roomId]);


	// Mark all unread messages as read when chat opens and messages are loaded
	useEffect(() => {
		if (!hasLoadedOnce || !socketInstance || !contact?.id || !actualSenderId || messages.length === 0) {
			return;
		}

		// Only clear once per contact
		if (clearedUnreadRef.current === contact.id) {
			return;
		}



		// Get all unread messages for this conversation
		// 🔑 FIXED: Handle doctor-staff shared read state
		const unreadMessages = messages.filter(m => {
			// Skip already read or already marked
			if (m.isRead || markAsReadRef.current.has(m.id)) {
				return false;
			}

			let shouldMark = false;

			// For PATIENT: mark as read if they are the receiver
			if (user?.role === 'PATIENT') {
				shouldMark = String(m.receiverId) === String(user.id);
			}
			// For STAFF: mark as read if they are the receiver OR if doctor sent via staff
			else if (user?.role === 'STAFF') {
				const isReceiver = String(m.receiverId) === String(user.id);
				const isDoctorViaStaff = m.sentViaStaffId === user.id;
				// 🔑 FIX: Also mark as read if receiverId is undefined (patient sent to staff)
				const isPatientToStaff = m.receiverId === "undefined" && m.senderId === contact.id;
				shouldMark = isReceiver || isDoctorViaStaff || isPatientToStaff;
			}
			// For DOCTOR: mark ALL messages as read since they're viewing the staff's conversation
			else if (user?.role === 'DOCTOR' && selectedStaff) {
				// 🔑 SIMPLIFIED: Doctor sees all messages in staff's conversation, so mark all as read
				shouldMark = true;
			}

			return shouldMark;
		});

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
		} catch { }
	}, [hasLoadedOnce, messages, socketInstance, contact?.id, actualSenderId, markAsRead, user?.id, user?.role, selectedStaff?.id]);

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

	const startEdit = (messageId: string, content: string) => {
		setEditingMessageId(messageId);
		setNewMessage(content);
		setIsEditing(true);
	};

	const cancelEdit = () => {
		setEditingMessageId(null);
		setNewMessage('');
		setIsEditing(false);
	};

	const saveEdit = async () => {
		if (!editingMessageId || !newMessage.trim()) return;
		try {
			const { editMessage: apiEditMessage } = await import('../services/chat.service');
			await apiEditMessage(editingMessageId, newMessage.trim());
			setMessages(prev => prev.map(m => m.id === editingMessageId ? { ...m, content: newMessage.trim(), isEdited: true } : m));
			cancelEdit();
		} catch (error) {
			console.error('Failed to save edit:', error);
		}
	};

	const deleteMe = async (messageId: string) => {
		try {
			const { deleteMessageForMe: apiDeleteForMe } = await import('../services/chat.service');
			await apiDeleteForMe(messageId);
			setMessages(prev => prev.filter(m => m.id !== messageId));
		} catch (error) {
			console.error('Failed to delete message for me:', error);
		}
	};

	const deleteEveryone = async (messageId: string) => {
		try {
			const { deleteMessageForEveryone: apiDeleteForEveryone } = await import('../services/chat.service');
			await apiDeleteForEveryone(messageId);
			setMessages(prev => prev.filter(m => m.id !== messageId));
		} catch (error) {
			console.error('Failed to delete message for everyone:', error);
		}
	};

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
		sendImage,
		sendVideo,
		sendFile,
		sendAudio,
		handleTyping,
		markAsRead,
		formatTime,
		formatDate,
		getInitials,
		hasLoadedOnce,
		// Edit/Delete
		isEditing,
		startEdit,
		cancelEdit,
		saveEdit,
		deleteMe,
		deleteEveryone,
	};
}


