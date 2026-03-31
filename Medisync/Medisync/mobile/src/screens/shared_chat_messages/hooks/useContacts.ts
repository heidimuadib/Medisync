import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import type { Contact, ContactsResult, ContactRole } from '../types/chat.types';
import { fetchContactsAndConversations, invalidateContactsCache, getCachedContacts, type ContactsFetchOptions } from '../services/contacts.service';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';

// Global preload state
let preloadedData: ContactsResult | null = null;
let preloadPromise: Promise<ContactsResult> | null = null;

export function useContacts(options: ContactsFetchOptions) {
	const { socket } = useSocket();
	const { user } = useAuth();

	const [contacts, setContacts] = useState<Contact[]>(preloadedData?.contacts || []);
	const contactsRef = useRef<Contact[]>(preloadedData?.contacts || []);

	useEffect(() => {
		contactsRef.current = contacts;
	}, [contacts]);
	const [conversations, setConversations] = useState<Contact[]>(preloadedData?.conversations || []);
	const [loading, setLoading] = useState(!preloadedData);
	const [searchQuery, setSearchQuery] = useState('');
	const [internalActiveChatId, setInternalActiveChatId] = useState<string | null>(options.activeChatId || null);
	const internalActiveChatRef = useRef<string | null>(options.activeChatId || null);
	const lastReadWatermarkRef = useRef<Record<string, number>>({});
	const processedMessagesRef = useRef<Set<string>>(new Set());

	// Sync activeChatId from options if provided (e.g. desktop side-by-side)
	useEffect(() => {
		if (options?.activeChatId) {
			setInternalActiveChatId(options.activeChatId);
			internalActiveChatRef.current = options.activeChatId;
		}
	}, [options?.activeChatId]);

	const load = useCallback(async (silent: boolean = false, force: boolean = false) => {
		// Inject currentUserId to avoid /auth/me call
		const opts = { ...options, currentUserId: user?.id };

		// Only hydrate from preloaded data on non-silent loads to avoid overwriting
		// recent socket-driven updates during background refreshes.
		if (!force && !silent && preloadedData) {
			setContacts(preloadedData.contacts);
			setConversations(preloadedData.conversations);
		}

		// Only hydrate from an in-flight preload on non-silent loads.
		if (!force && !silent && preloadPromise) {
			try {
				const result = await preloadPromise;
				setContacts(result.contacts);
				setConversations(result.conversations);
			} catch { }
		}

		// Otherwise, fetch normally
		if (!silent) {
			const cached = force ? null : await getCachedContacts(opts);
			if (cached && cached.contacts.length > 0) {
				setContacts(cached.contacts);
				setConversations(cached.conversations);
				setLoading(false); // 💡 Cache hit: turn off spinner immediately
				silent = true;     // But still fetch fresh data in background
			} else {
				setLoading(true);
			}
		}

		try {
			const res: ContactsResult = await fetchContactsAndConversations(opts, 1, searchQuery, force);
			const mergeLists = (prev: Contact[], incoming: Contact[]) => {
				const mapPrev = new Map<string, Contact>();
				prev.forEach(c => mapPrev.set(String(c.id), c));
				const mapNext = new Map<string, Contact>();
				incoming.forEach(c => mapNext.set(String(c.id), c));
				const ids = new Set<string>([...Array.from(mapPrev.keys()), ...Array.from(mapNext.keys())]);
				const merged: Contact[] = [];
				ids.forEach(id => {
					const a = mapPrev.get(id);
					const b = mapNext.get(id);
					if (a && b) {
						const aTime = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
						const bTime = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;

						// Start from b (network) then overlay a (local) if a is newer or has been read locally
						const combined: Contact = {
							...b,
							...a,
							sentViaStaffId: b.sentViaStaffId || a.sentViaStaffId,
						};

						// Unread count prioritization:
						const localUnread = Number((a as any).unreadCount ?? 0);
						const remoteUnread = Number((b as any).unreadCount ?? 0);
						const activeIdForCheck = options?.activeChatId || internalActiveChatRef.current;
						const isActiveChat = activeIdForCheck && String(id) === String(activeIdForCheck);
						const watermark = lastReadWatermarkRef.current[id] || 0;
						const isBeforeWatermark = bTime <= watermark;

						if (isActiveChat || isBeforeWatermark) {
							// 💡 CRITICAL: If this chat is currently open OR we recently 
							// marked it as read (watermark), unread MUST be 0.
							combined.unreadCount = 0;
						} else if (aTime >= bTime) {
							combined.unreadCount = localUnread;
						} else if (localUnread === 0 && remoteUnread > 0 && (aTime >= bTime - 30000 || isBeforeWatermark)) {
							combined.unreadCount = 0;
						} else {
							combined.unreadCount = remoteUnread;
						}

						if (aTime > bTime) {
							combined.lastMessage = a.lastMessage;
							combined.lastMessageTime = a.lastMessageTime;
							combined.lastMessageSenderId = a.lastMessageSenderId;
						} else {
							// Prefer network (b) if newer OR equal.
							// This ensures that when we refresh, the server data (the real source of truth) 
							// replaces any local socket-optimistic messages even if timestamps match.
							combined.lastMessage = b.lastMessage;
							combined.lastMessageTime = b.lastMessageTime;
							combined.lastMessageSenderId = b.lastMessageSenderId;
							combined.sentViaStaffId = (b as any).sentViaStaffId || (a as any).sentViaStaffId;
						}

						merged.push(combined);
					} else {
						merged.push((a || b)!);
					}
				});
				return merged;
			};
			setContacts(prev => mergeLists(prev, res.contacts));
			setConversations(prev => mergeLists(prev, res.conversations));
			// 💡 Optimization: Persist this fetch result as the new global preload
			// so that subsequent mounts (back navigation) are INSTANT.
			if (res && (res.contacts.length > 0 || res.conversations.length > 0)) {
				preloadedData = res;
			}
		} catch (error) {
			// Don't clear existing data on error - keep the previous data
			// This prevents the UI from becoming empty on network errors
		} finally {
			setLoading(false); // 💡 Always turn off loading at the end
		}
	}, [JSON.stringify(options)]);

	useEffect(() => { load(); }, [load]);

	// Listen for user status changes (activate/deactivate) to refresh contacts
	useEffect(() => {
		if (!socket || !user?.id) return;

		const handleUserStatusChanged = () => {
			invalidateContactsCache();
			load(true);
		};

		socket.on('user:status_changed', handleUserStatusChanged);
		return () => {
			socket.off('user:status_changed', handleUserStatusChanged);
		};
	}, [socket, user?.id, load]);

	// Listen for real-time socket messages to update conversation list
	useEffect(() => {
		if (!socket || !user?.id) {
			return;
		}

		const handleConnect = () => {
			if (socket && socket.connected && user?.id) {
				try {
					socket.emit('join', { room: `user:${user.id}` });
				} catch (error) {
				}
				if (String(user.role).toUpperCase() === 'DOCTOR' && options?.selectedStaffId) {
					try {
						socket.emit('join', { room: `user:${options.selectedStaffId}` });
					} catch (error) {
					}
				}
			}
		};

		// Join immediately if already connected
		if (socket.connected) {
			handleConnect();
		}

		const handleNewMessage = (msg: any) => {
			const messageContent = msg.messageText || msg.content || (
				(msg.audioUrl || msg.audio_url) ? '🎤 Voice Message' : 
				(msg.videoUrl || msg.video_url) ? '🎥 Video' :
				(msg.imageUrl || msg.image_url) ? '📷 Image' : 
				(msg.fileUrl || msg.file_url) ? '📄 Attachment' : ''
			);
			
			if (!msg || !msg.senderId || !msg.receiverId || (!messageContent && !msg.audioUrl && !msg.imageUrl && !msg.videoUrl && !msg.fileUrl)) {
				console.log('⚠️ [useContacts] Skipping message update due to missing content fields', msg);
				return;
			}

			// 🛡️ Deduplication safety: ignore if we already processed this message ID
			const messageId = String(msg.id || msg.messageId || '');
			if (messageId && processedMessagesRef.current.has(messageId)) {
				console.log(`🛡️ [useContacts] Ignoring duplicate message ${messageId}`);
				return;
			}

			const senderId = String(msg.senderId);
			const receiverId = String(msg.receiverId);
			const currentUserId = String(user.id);
			const role = String(user.role).toUpperCase();

			// 🛡️ Strict Ownership Check: If I am a PATIENT, I should ONLY process 
			// messages where I am explicitly the sender or receiver.
			if (role === 'PATIENT') {
				if (senderId !== currentUserId && receiverId !== currentUserId) {
					console.warn(`🚨 [useContacts] Unauthorized message drop: I am Patient ${currentUserId}, message is between ${senderId} and ${receiverId}`);
					return;
				}
			}
			if (messageId) {
				processedMessagesRef.current.add(messageId);
				// Cleanup set occasionally or keep last 100 for safety
				if (processedMessagesRef.current.size > 100) {
					const [first] = processedMessagesRef.current;
					processedMessagesRef.current.delete(first);
				}
			}

			const messageTime = msg.sent_at || msg.timestamp || new Date().toISOString();
			const viaStaffId = String(msg.sentViaStaffId || msg.sent_via_staff_id || '');
			const senderRole = String(msg.senderRole || msg.sender_role || '').toUpperCase();
			const receiverRole = String(msg.receiverRole || msg.receiver_role || '').toUpperCase();
			const selectedStaffId = options?.selectedStaffId ? String(options.selectedStaffId) : '';

			const originalId = senderId === currentUserId ? receiverId : senderId;
			console.log('📡 [useContacts] Payload:', { senderId, receiverId, role, senderRole, receiverRole, viaStaffId });
			
			let otherUserId = originalId;

			// Routing Logic
			if (role === 'DOCTOR') {
				// Doctor always wants to see the Patient thread if one is involved
				if (senderRole === 'PATIENT') otherUserId = senderId;
				else if (receiverRole === 'PATIENT') otherUserId = receiverId;
				else if (selectedStaffId) {
					if (senderId === selectedStaffId) otherUserId = receiverId;
					else if (receiverId === selectedStaffId) otherUserId = senderId;
					else if (viaStaffId === selectedStaffId) otherUserId = senderId === currentUserId ? receiverId : senderId;
				}
			} else if (role === 'STAFF') {
				// Staff always wants to see the Patient thread
				if (senderRole === 'PATIENT') otherUserId = senderId;
				else if (receiverRole === 'PATIENT') otherUserId = receiverId;
				else if (viaStaffId === currentUserId) {
					otherUserId = senderId === currentUserId ? receiverId : senderId;
				} else {
					// Guess based on known patients
					const senderIsKnown = contactsRef.current.some((c: any) => String(c.id) === senderId && String(c.role).toUpperCase() === 'PATIENT');
					const receiverIsKnown = contactsRef.current.some((c: any) => String(c.id) === receiverId && String(c.role).toUpperCase() === 'PATIENT');
					if (senderIsKnown) otherUserId = senderId;
					else if (receiverIsKnown) otherUserId = receiverId;
				}
			} else if (role === 'PATIENT') {
				// 💡 PATIENT routing: When a doctor sends via staff, the patient's
				// conversation is with the STAFF, not the doctor.
				if (viaStaffId && viaStaffId !== 'undefined' && viaStaffId !== 'null' && viaStaffId !== '') {
					// Doctor sent via staff → route to staff conversation
					otherUserId = viaStaffId;
				} else if (senderRole === 'STAFF') {
					otherUserId = senderId;
				} else if (receiverRole === 'STAFF') {
					otherUserId = receiverId;
				}
			}

			// Final safety: if Staff, NEVER route to a Doctor
			if (role === 'STAFF' && (senderRole === 'DOCTOR' || receiverRole === 'DOCTOR')) {
				if (senderRole === 'PATIENT') otherUserId = senderId;
				else if (receiverRole === 'PATIENT') otherUserId = receiverId;
			}

			// Final safety: ALWAYS prevent chatting with yourself
			if (!otherUserId || otherUserId === 'undefined' || otherUserId === 'null' || otherUserId === currentUserId) {
				otherUserId = senderId === currentUserId ? receiverId : senderId;
			}

			// STILL currentUserId? Drop it.
			if (!otherUserId || otherUserId === 'undefined' || otherUserId === 'null' || otherUserId === currentUserId) {
				console.warn('🚫 [useContacts] Routing Blocked: Self-chat detected or invalid ID', { otherUserId, currentUserId });
				return;
			}

			console.log(`🎯 [useContacts] Final Routing: ${originalId} -> ${otherUserId}`);
			try { invalidateContactsCache(); } catch { }

			const updateContact = (contact: Contact) => {
				if (String(contact.id) === otherUserId) {
					const finalSentViaStaffId = msg.sentViaStaffId || msg.sent_via_staff_id || contact.sentViaStaffId;
					const isMe = senderId === currentUserId;
					const activeIdForCheck = options?.activeChatId || internalActiveChatRef.current;
					const isActiveChat = activeIdForCheck && String(otherUserId) === String(activeIdForCheck);
					const isTeamViewer = (role === 'DOCTOR' || role === 'STAFF');
					const isFromPatient = (senderRole === 'PATIENT');
					const shouldClearUnread = isMe || isActiveChat || (isTeamViewer && !isFromPatient);

					return {
						...contact,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId,
						lastMessageSenderRole: senderRole,
						sentViaStaffId: finalSentViaStaffId,
						unreadCount: shouldClearUnread ? 0 : (Number(contact.unreadCount ?? 0) + 1),
					};
				}
				return contact;
			};

			const updater = (prev: Contact[]) => {
				const exists = prev.some(c => String(c.id) === otherUserId);
				if (!exists) {
					// No placeholder for Staff to avoid "Loading..."
					if (role === 'STAFF') {
						load(true).catch(() => { });
						return prev;
					}
					const isMe = senderId === currentUserId;
					const isTeamViewer = (role === 'DOCTOR' || role === 'STAFF');
					const isFromPatient = (senderRole === 'PATIENT');
					const rawName = msg.senderName || msg.sender_name || (senderRole === 'STAFF' ? 'Medical Staff' : (senderRole === 'DOCTOR' ? 'Doctor' : 'User'));
					const nameParts = rawName.split(' ');
					const firstName = nameParts[0] || '';
					const lastName = nameParts.slice(1).join(' ') || '';

					const placeholder: Contact = {
						id: otherUserId,
						first_name: firstName,
						last_name: lastName,
						email: msg.senderEmail || '',
						role: (receiverRole === 'PATIENT' || senderRole === 'PATIENT') ? 'PATIENT' : (senderRole as ContactRole),
						profile_picture_url: msg.senderAvatar || msg.sender_avatar || null,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId,
						lastMessageSenderRole: senderRole,
						sentViaStaffId: viaStaffId,
						unreadCount: (isMe || (isTeamViewer && !isFromPatient)) ? 0 : 1,
					};
					load(true).catch(() => { });
					return [placeholder, ...prev].sort((a, b) => 
						new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime()
					);
				}

				const updated = prev.map(updateContact);
				return updated.sort((a, b) => 
					new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime()
				);
			};

			setContacts(updater);
			setConversations(updater);
		};

		// Listen for socket connection and chat messages
		if (socket.connected) {
			handleConnect();
		}

		const connectHandler = () => {
			handleConnect();
		};

		const handleReadReceipt = (data: { messageId?: string; roomId: string, userId?: string, role?: string, contactId?: string }) => {
			const readByUserId = String(data.userId || '');
			const readByRole = String(data.role || '').toUpperCase();
			
			// 💡 SHARED READ Logic: If someone from the medical team (DOCTOR/STAFF) read it, 
			// and I am also part of the medical team, clear my unread count too.
			const isTeamRead = readByRole === 'STAFF' || readByRole === 'DOCTOR';
			const amITeam = String(user.role).toUpperCase() === 'STAFF' || String(user.role).toUpperCase() === 'DOCTOR';

			if (readByUserId !== String(user.id) && !(isTeamRead && amITeam)) {
				// Not me and not a team-wide read event
				return;
			}

			// 🎯 Identify target contact ID
			const targetIds = new Set<string>();
			if (data.contactId) {
				targetIds.add(String(data.contactId));
			}
			
			// Fallback: roomId format: chat_A_B or chat_A-B
			const participants = (data.roomId || '').replace('chat_', '').split(/[-_]/).map(p => p.replace('user:', ''));
			participants.forEach(p => {
				if (p !== String(user.id)) targetIds.add(p);
			});

			if (targetIds.size > 0) {
				const updateList = (prev: Contact[]) => prev.map(c =>
					targetIds.has(String(c.id)) ? { ...c, unreadCount: 0 } : c
				);
				setConversations(updateList);
				setContacts(updateList);
			} else {
				load(true).catch(() => { });
			}
		};

		socket.on('connect', connectHandler);
		socket.on('chat:message', handleNewMessage);
		socket.on('chat:read_receipt', handleReadReceipt);

		return () => {
			socket.off('connect', connectHandler);
			socket.off('chat:message', handleNewMessage);
			socket.off('chat:read_receipt', handleReadReceipt);
		};
	}, [socket, user?.id, user?.role, options?.selectedStaffId]);

	// Listen for chat opened events to clear unread count
	useEffect(() => {
		const onChatOpened = (data: any) => {
			const contactId = data?.contactId || data?.detail?.contactId;
			if (!contactId) return;

			// Clear unread count for this contact immediately
			lastReadWatermarkRef.current[String(contactId)] = Date.now();
			setInternalActiveChatId(String(contactId));
			internalActiveChatRef.current = String(contactId);
			
			const clearUnreadCount = (prev: Contact[]) => {
				const updated = prev.map(contact => {
					if (String(contact.id) === String(contactId)) {
						return {
							...contact,
							unreadCount: 0
						};
					}
					return contact;
				});

				// Check if unread count actually changed
				const updatedContact = updated.find(c => String(c.id) === String(contactId));
				const oldContact = prev.find(c => String(c.id) === String(contactId));

				if (updatedContact && oldContact && updatedContact.unreadCount !== oldContact.unreadCount) {
					return updated;
				}
				return prev;
			};

			setContacts(clearUnreadCount);
			setConversations(clearUnreadCount);
		};

		const onMessagesCleared = (data: any) => {
			const contactId = data?.contactId || data?.detail?.contactId;
			if (!contactId) return;

			// Clear lastMessage and lastMessageTime when all messages are deleted
			const clearLastMessage = (prev: Contact[]) => {
				const updated = prev.map(contact => {
					if (String(contact.id) === String(contactId)) {
						return {
							...contact,
							lastMessage: undefined,
							lastMessageTime: undefined,
							lastMessageSenderId: undefined,
							unreadCount: 0
						};
					}
					return contact;
				});

				// Check if anything changed
				const updatedContact = updated.find(c => String(c.id) === String(contactId));
				const oldContact = prev.find(c => String(c.id) === String(contactId));

				if (updatedContact && oldContact && (
					updatedContact.lastMessage !== oldContact.lastMessage ||
					updatedContact.lastMessageTime !== oldContact.lastMessageTime ||
					updatedContact.unreadCount !== oldContact.unreadCount
				)) {
					return updated;
				}
				return prev;
			};

			setContacts(clearLastMessage);
			setConversations(clearLastMessage);
		};

		const onChatClosed = (data: any) => {
			const contactId = data?.contactId || data?.detail?.contactId;
			if (!contactId) return;
			setInternalActiveChatId(prev => {
				const newVal = String(prev) === String(contactId) ? null : prev;
				internalActiveChatRef.current = newVal;
				return newVal;
			});
		};

		// Web
		if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
			window.addEventListener('chat:opened', onChatOpened as EventListener);
			window.addEventListener('chat:closed', onChatClosed as EventListener);
			window.addEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
		}
		// Native
		try {
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.addListener) {
				const sub1 = RN.DeviceEventEmitter.addListener('chat:opened', onChatOpened);
				const sub2 = RN.DeviceEventEmitter.addListener('chat:closed', onChatClosed);
				const sub3 = RN.DeviceEventEmitter.addListener('chat:messages_cleared', onMessagesCleared);
				return () => {
					if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
						window.removeEventListener('chat:opened', onChatOpened as EventListener);
						window.removeEventListener('chat:closed', onChatClosed as EventListener);
						window.removeEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
					}
					sub1?.remove?.();
					sub2?.remove?.();
					sub3?.remove?.();
				};
			}
		} catch { }

		return () => {
			if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
				window.removeEventListener('chat:opened', onChatOpened as EventListener);
				window.removeEventListener('chat:closed', onChatClosed as EventListener);
				window.removeEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
			}
		};
	}, []);

	// Listen for global refresh events from chat send/receive/message deletion
	// This is a fallback for when socket updates might miss or for initial loads
	useEffect(() => {
		const onRefresh = () => {
			preloadPromise = null;
			preloadedData = null;
			// Use silent mode to avoid showing loading spinner on real-time updates
			load(true);
		};

		const onMessagesCleared = () => {
			// When messages are cleared, force a refresh to get updated conversation data
			preloadPromise = null;
			preloadedData = null;
			load(true);
		};
		// Web
		if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
			window.addEventListener('contacts:refresh', onRefresh);
			window.addEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
		}
		// Native
		try {
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.addListener) {
				const sub1 = RN.DeviceEventEmitter.addListener('contacts:refresh', onRefresh);
				const sub2 = RN.DeviceEventEmitter.addListener('chat:messages_cleared', onMessagesCleared);
				return () => {
					if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
						window.removeEventListener('contacts:refresh', onRefresh);
						window.removeEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
					}
					sub1?.remove?.();
					sub2?.remove?.();
				};
			}
		} catch { }

		return () => {
			if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
				window.removeEventListener('contacts:refresh', onRefresh);
				window.removeEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
			}
		};
	}, [load]);

	const filteredContacts = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return contacts;
		return contacts.filter(c =>
			c.first_name.toLowerCase().includes(q) ||
			c.last_name.toLowerCase().includes(q) ||
			c.email.toLowerCase().includes(q) ||
			(c.specialization ? c.specialization.toLowerCase().includes(q) : false)
		);
	}, [contacts, searchQuery]);

	const filteredConversations = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return conversations;
		return conversations.filter(c =>
			c.first_name.toLowerCase().includes(q) ||
			c.last_name.toLowerCase().includes(q) ||
			c.email.toLowerCase().includes(q) ||
			(c.lastMessage ? c.lastMessage.toLowerCase().includes(q) : false)
		);
	}, [conversations, searchQuery]);

	const getInitials = useCallback((firstName: string, lastName: string): string => {
		return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
	}, []);

	const formatLastMessageTime = useCallback((timestamp?: string): string => {
		if (!timestamp) return 'No messages';

		try {
			const date = new Date(timestamp);
			if (isNaN(date.getTime())) {
				return 'No messages';
			}

			// Check if message is from today
			const today = new Date();
			const isToday = date.toDateString() === today.toDateString();

			if (isToday) {
				// Show time for today's messages (e.g., "4:00 PM")
				const hours = date.getHours();
				const minutes = date.getMinutes();
				const ampm = hours >= 12 ? 'PM' : 'AM';
				const displayHours = hours % 12 || 12;
				const displayMinutes = minutes.toString().padStart(2, '0');
				return `${displayHours}:${displayMinutes} ${ampm}`;
			} else {
				// Show date for messages from other days (e.g., "Nov 6")
				const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
				const month = months[date.getMonth()];
				const day = date.getDate();
				return `${month} ${day}`;
			}
		} catch (error) {
			return 'No messages';
		}
	}, []);

	return {
		loading,
		contacts,
		conversations,
		filteredContacts,
		filteredConversations,
		searchQuery,
		setSearchQuery,
		loadMessages: load,
		refresh: (silent?: boolean) => load(silent, true),
		getInitials,
		formatLastMessageTime,
	};
}

// Preload function to be called when app starts
export async function preloadContacts(options: ContactsFetchOptions): Promise<void> {
	if (preloadedData || preloadPromise) return; // Already preloaded or in progress

	preloadPromise = fetchContactsAndConversations(options);
	try {
		preloadedData = await preloadPromise;
	} catch (error) {
		preloadPromise = null; // Reset so it can be retried
	}
}


