import { useEffect, useMemo, useState, useCallback } from 'react';
import type { Contact, ContactsResult } from '../types/chat.types';
import { fetchContactsAndConversations, type ContactsFetchOptions } from '../services/contacts.service';

// Global preload state
let preloadedData: ContactsResult | null = null;
let preloadPromise: Promise<ContactsResult> | null = null;

export function useContacts(options: ContactsFetchOptions) {
	console.log('[useContacts] HOOK CALLED with options:', options);
	const [contacts, setContacts] = useState<Contact[]>(preloadedData?.contacts || []);
	const [conversations, setConversations] = useState<Contact[]>(preloadedData?.conversations || []);
	const [loading, setLoading] = useState<boolean>(false); // Start with false since we have preloaded data
	const [searchQuery, setSearchQuery] = useState<string>('');

	const load = useCallback(async () => {
		console.log('[useContacts] load() function called');
		// If we already have preloaded data, use it immediately
		if (preloadedData) {
			setContacts(preloadedData.contacts);
			setConversations(preloadedData.conversations);
			try {
				console.log('[useContacts] using preloaded data:', {
					contacts: preloadedData.contacts.length,
					conversations: preloadedData.conversations.length,
					firstConv: preloadedData.conversations[0] ? {
						id: preloadedData.conversations[0].id,
						name: `${preloadedData.conversations[0].first_name} ${preloadedData.conversations[0].last_name}`,
						lastMessage: preloadedData.conversations[0].lastMessage,
						lastMessageTime: preloadedData.conversations[0].lastMessageTime,
					} : null,
				});
			} catch {}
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
		setLoading(true);
		try {
			const res: ContactsResult = await fetchContactsAndConversations(options);
			setContacts(res.contacts);
			setConversations(res.conversations);
			try {
				console.log('[useContacts] loaded from API:', {
					contacts: res.contacts.length,
					conversations: res.conversations.length,
					firstConv: res.conversations[0] ? {
						id: res.conversations[0].id,
						name: `${res.conversations[0].first_name} ${res.conversations[0].last_name}`,
						lastMessage: res.conversations[0].lastMessage,
						lastMessageTime: res.conversations[0].lastMessageTime,
					} : null,
				});
			} catch {}
		} finally {
			setLoading(false);
		}
	}, [JSON.stringify(options)]);

	useEffect(() => { load(); }, [load]);

	// Listen for global refresh events from chat send/receive
	useEffect(() => {
		const onRefresh = () => { preloadPromise = null; preloadedData = null; load(); };
		// Web
		if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
			window.addEventListener('contacts:refresh', onRefresh);
		}
		// Native
		try {
			// @ts-ignore
			const RN = require('react-native');
			if (RN?.DeviceEventEmitter?.addListener) {
				const sub = RN.DeviceEventEmitter.addListener('contacts:refresh', onRefresh);
				return () => {
					if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
						window.removeEventListener('contacts:refresh', onRefresh);
					}
					sub?.remove?.();
				};
			}
		} catch {}

		return () => {
			if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
				window.removeEventListener('contacts:refresh', onRefresh);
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
		const date = new Date(timestamp);
		const now = new Date();
		const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
		if (diffInHours < 1) return 'Just now';
		if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
		if (diffInHours < 48) return 'Yesterday';
		return date.toLocaleDateString();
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
		console.log('📦 Contacts preloaded successfully');
	} catch (error) {
		console.error('❌ Failed to preload contacts:', error);
		preloadPromise = null; // Reset so it can be retried
	}
}


