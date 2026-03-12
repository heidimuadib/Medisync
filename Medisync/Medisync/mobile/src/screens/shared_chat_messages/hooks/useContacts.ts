import { useEffect, useMemo, useState, useCallback } from 'react';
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
	const [conversations, setConversations] = useState<Contact[]>(preloadedData?.conversations || []);
	const [loading, setLoading] = useState<boolean>(false);
	const [searchQuery, setSearchQuery] = useState<string>('');

	const load = useCallback(async (silent: boolean = false) => {
		// Only hydrate from preloaded data on non-silent loads to avoid overwriting
		// recent socket-driven updates during background refreshes.
		if (!silent && preloadedData) {
			setContacts(preloadedData.contacts);
			setConversations(preloadedData.conversations);
		}

		// Only hydrate from an in-flight preload on non-silent loads.
		if (!silent && preloadPromise) {
			try {
				const result = await preloadPromise;
				setContacts(result.contacts);
				setConversations(result.conversations);
			} catch { }
		}

		// Otherwise, fetch normally
		if (!silent) {
			const cached = await getCachedContacts(options);
			if (cached && cached.contacts.length > 0) {
				setContacts(cached.contacts);
				setConversations(cached.conversations);
				// We have valid cache, so do the actual network fetch silently
				silent = true;
			} else {
				setLoading(true);
			}
		}
		try {
			const res: ContactsResult = await fetchContactsAndConversations(options);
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
						// If local (a) says 0 (likely from an optimistic mark-as-read), 
						// but network (b) still says >0, trust the local 0 if times are very close or a is newer.
						const localUnread = Number((a as any).unreadCount ?? 0);
						const remoteUnread = Number((b as any).unreadCount ?? 0);

						if (localUnread === 0 && remoteUnread > 0 && aTime >= bTime - 5000) {
							combined.unreadCount = 0;
						} else {
							combined.unreadCount = remoteUnread;
						}

						// ALWAYS trust the network response for message content to handle server-side deletions correctly.
						// Previously this checked if `bTime > aTime` which incorrectly kept deleted messages in the UI.
						combined.lastMessage = b.lastMessage;
						combined.lastMessageTime = b.lastMessageTime;
						combined.lastMessageSenderId = b.lastMessageSenderId;
						merged.push(combined);
					} else {
						merged.push((a || b)!);
					}
				});
				return merged;
			};
			setContacts(prev => mergeLists(prev, res.contacts));
			setConversations(prev => mergeLists(prev, res.conversations));
		} catch (error) {
			// Don't clear existing data on error - keep the previous data
			// This prevents the UI from becoming empty on network errors
		} finally {
			if (!silent) {
				setLoading(false);
			}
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

			// Handle different message formats from backend
			// User room emits: { content, senderId, receiverId, timestamp }
			// Chat room emits: { messageText, senderId, receiverId, sent_at }
			const messageContent = msg.messageText || msg.content || '';
			if (!msg || !msg.senderId || !msg.receiverId || !messageContent) {
				return;
			}

			const senderId = String(msg.senderId);
			const receiverId = String(msg.receiverId);
			const currentUserId = String(user.id);
			const messageTime = msg.sent_at || msg.timestamp || new Date().toISOString();
			const viaStaffId = String(msg.sentViaStaffId || msg.sent_via_staff_id || '');
			const role = String(user.role).toUpperCase();
			const selectedStaffId = options?.selectedStaffId ? String(options.selectedStaffId) : '';



			let otherUserId = senderId === currentUserId ? receiverId : senderId;
			if (role === 'DOCTOR' && selectedStaffId) {
				// 1. Direct Chat between Doctor and Selected Staff
				if ((senderId === currentUserId && receiverId === selectedStaffId) ||
					(senderId === selectedStaffId && receiverId === currentUserId)) {
					otherUserId = selectedStaffId;
				}
				// 2. Patient Chat viewed via Selected Staff
				else if (senderId === selectedStaffId) {
					otherUserId = receiverId; // Staff sent to patient, update patient thread
				} else if (receiverId === selectedStaffId) {
					otherUserId = senderId; // Patient sent to staff, update patient thread
				} else if (viaStaffId === selectedStaffId && (senderId === currentUserId || receiverId === currentUserId)) {
					otherUserId = senderId === currentUserId ? receiverId : senderId;
				} else if (senderId !== currentUserId && receiverId !== currentUserId) {
					// FIXED: Check if this message involves the selected staff
					// If patient↔staff conversation involves doctor's selected staff, show it
					if (senderId === selectedStaffId || receiverId === selectedStaffId || viaStaffId === selectedStaffId) {
						// Determine who the "other user" is in this conversation
						if (senderId === selectedStaffId) {
							otherUserId = receiverId; // Staff sent to patient
						} else if (receiverId === selectedStaffId) {
							otherUserId = senderId; // Patient sent to staff
						} else {
							return;
						}
					} else {
						return;
					}
				}
			}
			if (role === 'STAFF' && viaStaffId && viaStaffId === currentUserId && receiverId !== currentUserId) {
				otherUserId = receiverId;
			} else if (role === 'STAFF') {
			}


			const updateContact = (contact: Contact) => {
				if (String(contact.id) === otherUserId) {
					const newSentViaStaffId = msg.sentViaStaffId || msg.sent_via_staff_id || msg.sentviastaffid;
					let inferredSentViaStaffId = newSentViaStaffId;
					if (!inferredSentViaStaffId && role === 'DOCTOR' && selectedStaffId) {
						if (senderId === selectedStaffId || receiverId === selectedStaffId || viaStaffId === selectedStaffId) {
							inferredSentViaStaffId = selectedStaffId;
						}
					}
					const finalSentViaStaffId = inferredSentViaStaffId || contact.sentViaStaffId;
					const updated = {
						...contact,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId,
						sentViaStaffId: finalSentViaStaffId,
						unreadCount: senderId === currentUserId ? 0 : (Number(contact.unreadCount ?? 0) + 1),
					};
					return updated;
				}
				return contact;
			};

			// Update contacts list with new message
			setContacts(prev => {
				const contactExists = prev.some(c => String(c.id) === otherUserId);

				// If contact doesn't exist, create a placeholder and trigger background refresh
				if (!contactExists) {
					// Create optimistic placeholder contact with message info
					const newSentViaStaffId = msg.sentViaStaffId || msg.sent_via_staff_id || msg.sentviastaffid;
					let inferredSentViaStaffId = newSentViaStaffId;
					if (!inferredSentViaStaffId && role === 'DOCTOR' && selectedStaffId) {
						if (senderId === selectedStaffId || receiverId === selectedStaffId || viaStaffId === selectedStaffId) {
							inferredSentViaStaffId = selectedStaffId;
						}
					}

					const placeholderContact: Contact = {
						id: otherUserId,
						first_name: 'Loading',
						last_name: '...',
						email: '',
						role: 'PATIENT' as ContactRole,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId,
						sentViaStaffId: inferredSentViaStaffId,
						unreadCount: senderId === currentUserId ? 0 : 1,
					};

					// Invalidate cache to force fresh fetch and then refresh in background
					try { invalidateContactsCache(); } catch { }
					load(true).catch(() => { });

					// Add placeholder and sort immediately to ensure newest at top
					const updatedList = [placeholderContact, ...prev].sort((a, b) => {
						const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
						const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
						return timeB - timeA; // Most recent first
					});

					return updatedList;
				}

				// Create new array with updated contact to ensure React detects the change
				const updated = prev.map(updateContact);

				// Check if anything actually changed by comparing the updated contact
				const updatedContact = updated.find(c => String(c.id) === otherUserId);
				const oldContact = prev.find(c => String(c.id) === otherUserId);

				if (!updatedContact || !oldContact) {
					return updated;
				}

				const changed = updatedContact.lastMessage !== oldContact.lastMessage ||
					updatedContact.lastMessageTime !== oldContact.lastMessageTime ||
					updatedContact.lastMessageSenderId !== oldContact.lastMessageSenderId ||
					updatedContact.sentViaStaffId !== oldContact.sentViaStaffId || // NEW: Check sentViaStaffId change
					updatedContact.unreadCount !== oldContact.unreadCount;

				// Sort by lastMessageTime to keep most recent at top
				if (changed) {
					return updated.sort((a, b) => {
						const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
						const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
						return timeB - timeA; // Most recent first
					});
				}

				return prev;
			});

			// Also update conversations (they're the same as contacts in this case)
			setConversations(prev => {
				const contactExists = prev.some(c => String(c.id) === otherUserId);

				if (!contactExists) {
					// Create optimistic placeholder contact with message info
					const newSentViaStaffId = msg.sentViaStaffId || msg.sent_via_staff_id || msg.sentviastaffid;
					let inferredSentViaStaffId = newSentViaStaffId;
					if (!inferredSentViaStaffId && role === 'DOCTOR' && selectedStaffId) {
						if (senderId === selectedStaffId || receiverId === selectedStaffId || viaStaffId === selectedStaffId) {
							inferredSentViaStaffId = selectedStaffId;
						}
					}

					const placeholderContact: Contact = {
						id: otherUserId,
						first_name: 'Loading',
						last_name: '...',
						email: '',
						role: 'PATIENT' as ContactRole,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId,
						sentViaStaffId: inferredSentViaStaffId,
						unreadCount: senderId === currentUserId ? 0 : 1,
					};

					// Invalidate cache to force fresh fetch and then load in background without showing loading state
					try { invalidateContactsCache(); } catch { }
					load(true).catch(() => { }); // Silent background refresh

					// Add placeholder and sort immediately to ensure newest at top
					const updatedList = [placeholderContact, ...prev].sort((a, b) => {
						const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
						const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
						return timeB - timeA; // Most recent first
					});

					return updatedList;
				}

				const updated = prev.map(updateContact);

				// Check if anything actually changed by comparing the updated contact
				const updatedContact = updated.find(c => String(c.id) === otherUserId);
				const oldContact = prev.find(c => String(c.id) === otherUserId);

				if (!updatedContact || !oldContact) {
					return updated; // Safety fallback
				}

				const changed = updatedContact.lastMessage !== oldContact.lastMessage ||
					updatedContact.lastMessageTime !== oldContact.lastMessageTime ||
					updatedContact.lastMessageSenderId !== oldContact.lastMessageSenderId ||
					updatedContact.sentViaStaffId !== oldContact.sentViaStaffId || // NEW: Check sentViaStaffId change
					updatedContact.unreadCount !== oldContact.unreadCount;

				// Sort by lastMessageTime to keep most recent at top
				if (changed) {
					return updated.sort((a, b) => {
						const timeA = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
						const timeB = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
						return timeB - timeA; // Most recent first
					});
				}

				return prev;
			});
		};

		// Listen for socket connection and chat messages
		if (socket.connected) {
			handleConnect();
		}

		const connectHandler = () => {
			handleConnect();
		};

		const handleReadReceipt = (data: { messageId: string; roomId: string, markedForUsers?: string[] }) => {
			// roomId format is usually user:A-user:B
			const participants = (data.roomId || '').split('-').map(p => p.replace('user:', ''));
			const otherId = participants.find(p => p !== String(user.id) && p !== String(options?.selectedStaffId));

			// For doctor/staff shared read state, update specific conversation if we can identify it
			if (user.role === 'DOCTOR' || user.role === 'STAFF') {
				if (otherId && conversations.length > 0) {
					const updateList = (prev: Contact[]) => prev.map(c =>
						String(c.id) === String(otherId) ? { ...c, unreadCount: 0 } : c
					);
					setConversations(updateList);
					setContacts(updateList);
				} else {
					// Fallback to global clear IF we can't identify participants or list is empty
					// but only do it if the user IS viewing that specific room or similar
					load(true).catch(() => { });
				}
			} else {
				// PATIENT - clear the specific doctor/staff
				if (otherId) {
					const updateList = (prev: Contact[]) => prev.map(c =>
						String(c.id) === String(otherId) ? { ...c, unreadCount: 0 } : c
					);
					setConversations(updateList);
					setContacts(updateList);
				}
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

		// Web
		if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
			window.addEventListener('chat:opened', onChatOpened as EventListener);
			window.addEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
		}
		// Native
		try {
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.addListener) {
				const sub1 = RN.DeviceEventEmitter.addListener('chat:opened', onChatOpened);
				const sub2 = RN.DeviceEventEmitter.addListener('chat:messages_cleared', onMessagesCleared);
				return () => {
					if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
						window.removeEventListener('chat:opened', onChatOpened as EventListener);
						window.removeEventListener('chat:messages_cleared', onMessagesCleared as EventListener);
					}
					sub1?.remove?.();
					sub2?.remove?.();
				};
			}
		} catch { }

		return () => {
			if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
				window.removeEventListener('chat:opened', onChatOpened as EventListener);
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
		refresh: load,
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


