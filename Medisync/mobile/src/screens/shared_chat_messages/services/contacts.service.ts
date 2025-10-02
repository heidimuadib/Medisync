import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import type { Contact, ContactRole, ContactsResult } from '../types/chat.types';

const getToken = async (): Promise<string | null> => {
	if (typeof window !== 'undefined' && (window as any).localStorage) {
		try { return localStorage.getItem('access_token'); } catch { return null; }
	}
	try {
		const SecureStore: any = await import('expo-secure-store');
		const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
		if (typeof getItemAsync === 'function') return await getItemAsync('access_token');
	} catch {}
	return null;
};

const mapToContact = (raw: any, role: ContactRole): Contact => ({
	id: raw.id,
	first_name: raw.first_name || raw.firstName || '',
	last_name: raw.last_name || raw.lastName || '',
	email: raw.email,
	role,
	specialization: raw.specialization,
	profile_picture_url: raw.profile_picture_url,
	lastMessage: raw.lastMessage,
	lastMessageTime: raw.lastMessageTime,
	unreadCount: raw.unreadCount,
	isOnline: !!raw.isOnline,
	lastSeen: raw.lastSeen,
});

export type ContactsFetchOptions = {
	includePatients?: boolean;
	includeDoctors?: boolean;
	includeStaff?: boolean;
};

export async function fetchContactsAndConversations(options: ContactsFetchOptions): Promise<ContactsResult> {
	const token = await getToken();
	if (!token) return { contacts: [], conversations: [] };
	const headers = { headers: { Authorization: `Bearer ${token}` } } as const;

	const requests: Promise<any>[] = [];
	const roles: ContactRole[] = [];

	if (options.includeDoctors) {
		requests.push(axios.get(getApiUrl('/users/doctors'), headers));
		roles.push('DOCTOR');
	}
	if (options.includePatients) {
		requests.push(axios.get(getApiUrl('/users/patients'), headers));
		roles.push('PATIENT');
	}
	if (options.includeStaff) {
		requests.push(axios.get(getApiUrl('/users/staff'), headers));
		roles.push('STAFF');
	}

	const convReq = axios.get(getApiUrl('/conversations'), headers).catch(() => ({ data: [] }));
	const settled = await Promise.allSettled([...requests, convReq]);

	const contacts: Contact[] = [];
	let conversationsRaw: any[] = [];

	settled.forEach((res, idx) => {
		if (res.status === 'fulfilled') {
			if (idx < requests.length) {
				const role = roles[idx] as ContactRole;
				const list = Array.isArray(res.value.data) ? res.value.data : [];
				list.forEach((item: any) => contacts.push(mapToContact(item, role)));
			} else {
				conversationsRaw = Array.isArray(res.value.data) ? res.value.data : [];
			}
		}
	});

	// Merge conversation meta into contacts
	const mapWithMeta = contacts.map(c => {
		const meta = conversationsRaw.find((m: any) => m.id === c.id);
		return meta ? { ...c, lastMessage: meta.lastMessage, lastMessageTime: meta.lastMessageTime, unreadCount: meta.unreadCount } : c;
	});

	const conversations = mapWithMeta
		.filter(c => c.lastMessage && c.lastMessageTime)
		.sort((a, b) => new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime());

	return { contacts: mapWithMeta, conversations };
}


