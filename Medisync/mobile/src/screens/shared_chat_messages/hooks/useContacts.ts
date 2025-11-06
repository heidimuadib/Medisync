import { useEffect, useMemo, useState, useCallback } from 'react';
import type { Contact, ContactsResult } from '../types/chat.types';
import { fetchContactsAndConversations, type ContactsFetchOptions } from '../services/contacts.service';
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
		// If we already have preloaded data, use it immediately
		if (preloadedData) {
			setContacts(preloadedData.contacts);
			setConversations(preloadedData.conversations);
			return;
		}

		// If preload is in progress, wait for it
		if (preloadPromise) {
			const result = await preloadPromise;
			setContacts(result.contacts);
			setConversations(result.conversations);
			return;
		}

		// Otherwise, fetch normally
		if (!silent) {
		setLoading(true);
		}
		try {
			const res: ContactsResult = await fetchContactsAndConversations(options);
			setContacts(res.contacts);
			setConversations(res.conversations);
		} finally {
			if (!silent) {
			setLoading(false);
			}
		}
	}, [JSON.stringify(options)]);

	useEffect(() => { load(); }, [load]);

	// Listen for real-time socket messages to update conversation list
	useEffect(() => {
		if (!socket || !user?.id) {
			return;
		}

		// Join user room when socket connects
		const handleConnect = () => {
			if (socket && socket.connected && user?.id) {
				try {
					socket.emit('join', { room: `user:${user.id}` });
				} catch (error) {
					// Silently handle join errors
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
			const messageContent = msg.messageText || msg.content;
			if (!msg || !msg.senderId || !msg.receiverId || !messageContent) {
				return;
			}

			const senderId = String(msg.senderId);
			const receiverId = String(msg.receiverId);
			const currentUserId = String(user.id);
			const messageTime = msg.sent_at || msg.timestamp || new Date().toISOString();

			// Determine the other user (the one we're chatting with)
			const otherUserId = senderId === currentUserId ? receiverId : senderId;

			// Update function to modify contacts
			const updateContact = (contact: Contact) => {
				if (String(contact.id) === otherUserId) {
					return {
						...contact,
						lastMessage: messageContent,
						lastMessageTime: messageTime,
						lastMessageSenderId: senderId, // Track who sent the last message
						// If current user sent the message, unreadCount is 0. Otherwise, increment it.
						unreadCount: senderId === currentUserId ? 0 : ((contact.unreadCount || 0) + 1),
					};
				}
				return contact;
			};

			// Update contacts list with new message
			setContacts(prev => {
				const contactExists = prev.some(c => String(c.id) === otherUserId);
				
				// If contact doesn't exist, trigger refresh to get updated contact list (but don't show loading)
				if (!contactExists) {
					load(true).catch(() => {});
					return prev;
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
					updatedContact.unreadCount !== oldContact.unreadCount;

				// Only return new array if something changed
				return changed ? updated : prev;
			});

			// Also update conversations (they're the same as contacts in this case)
			setConversations(prev => {
				const contactExists = prev.some(c => String(c.id) === otherUserId);
				
				if (!contactExists) {
					// Load in background without showing loading state
					load(true).catch(() => {}); // Silent background refresh
					return prev;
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
					updatedContact.unreadCount !== oldContact.unreadCount;

				return changed ? updated : prev;
			});
		};

		// Listen for socket connection and chat messages
		if (socket.connected) {
			handleConnect();
		}
		
		const connectHandler = () => {
			handleConnect();
		};

		const handleReadReceipt = (data: any) => {
			// When a message is read, decrement unread count for the sender
			const senderId = String(data.senderId);
			const receiverId = String(data.receiverId);
			const currentUserId = String(user.id);
			const readBy = String(data.readBy);
			
			// Only update if the current user read a message (they are the receiver)
			// If we read a message, it means we received it, so senderId is the other person
			if (readBy === currentUserId && receiverId === currentUserId && senderId !== currentUserId) {
				// Decrement unread count for the contact who sent the message
				const otherUserId = senderId;
				
				const updateUnreadCount = (prev: Contact[]) => {
					const contactExists = prev.some(c => String(c.id) === otherUserId);
					if (!contactExists) {
						return prev;
					}
					
					const updated = prev.map(contact => {
						if (String(contact.id) === otherUserId) {
							const newUnreadCount = Math.max(0, (contact.unreadCount || 0) - 1);
							return {
								...contact,
								unreadCount: newUnreadCount
							};
						}
						return contact;
					});
					
					// Check if unread count actually changed
					const updatedContact = updated.find(c => String(c.id) === otherUserId);
					const oldContact = prev.find(c => String(c.id) === otherUserId);
					
					if (updatedContact && oldContact && updatedContact.unreadCount !== oldContact.unreadCount) {
						return updated;
					}
					return prev;
				};
				
				setContacts(updateUnreadCount);
				setConversations(updateUnreadCount);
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
	}, [socket, user?.id]); // Removed 'load' from dependencies to prevent constant re-setup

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
		} catch {}
		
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
		} catch {}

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


