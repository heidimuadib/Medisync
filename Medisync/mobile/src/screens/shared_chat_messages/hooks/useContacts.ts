import { useEffect, useMemo, useState } from 'react';
import type { Contact, ContactsResult } from '../types/chat.types';
import { fetchContactsAndConversations, type ContactsFetchOptions } from '../services/contacts.service';

export function useContacts(options: ContactsFetchOptions) {
	const [contacts, setContacts] = useState<Contact[]>([]);
	const [conversations, setConversations] = useState<Contact[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [searchQuery, setSearchQuery] = useState<string>('');

	const load = async () => {
		setLoading(true);
		try {
			const res: ContactsResult = await fetchContactsAndConversations(options);
			setContacts(res.contacts);
			setConversations(res.conversations);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { load(); }, [options.includeDoctors, options.includePatients, options.includeStaff]);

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

	const getInitials = (firstName: string, lastName: string): string => {
		return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
	};

	const formatLastMessageTime = (timestamp?: string): string => {
		if (!timestamp) return 'No messages';
		const date = new Date(timestamp);
		const now = new Date();
		const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
		if (diffInHours < 1) return 'Just now';
		if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
		if (diffInHours < 48) return 'Yesterday';
		return date.toLocaleDateString();
	};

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


