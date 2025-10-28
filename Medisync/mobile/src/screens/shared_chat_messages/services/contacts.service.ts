import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import type { Contact, ContactRole, ContactsResult } from '../types/chat.types';

// Simple in-memory cache with size limits
const cache = new Map<string, { data: ContactsResult; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_SIZE = 1000; // Maximum cache entries

// Clean up cache when it gets too large
const cleanupCache = () => {
  if (cache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(cache.entries());
    // Remove oldest 20% of entries
    const toRemove = entries.slice(0, Math.floor(entries.length * 0.2));
    toRemove.forEach(([key]) => cache.delete(key));
    console.log(`🧹 Cleaned up ${toRemove.length} cache entries`);
  }
};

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
    // Prefer underlying user account id for messaging, then fall back to profile id
    id: String(
        raw.user_id ??
        raw.userId ??
        raw.user?.id ??
        raw.id ??
        raw.uuid ??
        raw._id ??
        ''
    ),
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

export async function fetchContactsAndConversations(options: ContactsFetchOptions, page: number = 1, search?: string): Promise<ContactsResult> {
	// Create cache key
	const cacheKey = JSON.stringify({ options, page, search });
	const cached = cache.get(cacheKey);
	
	// Return cached data if still valid
	if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
		console.log('📦 Serving contacts from cache');
		return cached.data;
	}

	console.log('🗄️ Fetching contacts from API');
	
	const token = await getToken();
	if (!token) return { contacts: [], conversations: [] };
	const headers = { headers: { Authorization: `Bearer ${token}` } } as const;

	// Get current user info to exclude from contacts
	let currentUserId: string | null = null;
	try {
		const userRes = await axios.get(getApiUrl('/auth/me'), headers);
		currentUserId = userRes.data?.id || null;
	} catch (error) {
		console.warn('Could not fetch current user info:', error);
	}

	const requests: Promise<any>[] = [];
	const roles: ContactRole[] = [];

	if (options.includeDoctors) {
		const params = new URLSearchParams();
		params.append('page', page.toString());
		params.append('limit', '50');
		if (search) params.append('search', search);
		requests.push(axios.get(getApiUrl(`/users/doctors?${params.toString()}`), headers));
		roles.push('DOCTOR');
	}
	if (options.includePatients) {
		const params = new URLSearchParams();
		params.append('page', page.toString());
		params.append('limit', '50');
		if (search) params.append('search', search);
		requests.push(axios.get(getApiUrl(`/users/patients?${params.toString()}`), headers));
		roles.push('PATIENT');
	}
	if (options.includeStaff) {
		const params = new URLSearchParams();
		params.append('page', page.toString());
		params.append('limit', '50');
		if (search) params.append('search', search);
		requests.push(axios.get(getApiUrl(`/users/staff?${params.toString()}`), headers));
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
				const responseData = res.value.data;
				
				// Handle paginated response format
				const list = responseData[role.toLowerCase() + 's'] || responseData.doctors || responseData.patients || responseData.staff || [];
				
				list.forEach((item: any) => {
					// Exclude current user from contacts
					if (currentUserId && item.id === currentUserId) {
						return;
					}
					contacts.push(mapToContact(item, role));
				});
			} else {
				conversationsRaw = Array.isArray(res.value.data) ? res.value.data : [];
			}
		}
	});

	console.log('[contacts.service] RAW CONTACTS:', contacts.map((c) => ({id: c.id, first_name: c.first_name, last_name: c.last_name, email: c.email})));
	console.log('[contacts.service] RAW CONVERSATIONS:', conversationsRaw.map((m) => ({id: m.id, first_name: m.first_name, last_name: m.last_name, lastMessage: m.lastMessage ?? m.lastmessage, lastMessageTime: m.lastMessageTime ?? m.lastmessagetime ?? m.last_message_time})));
	// Merge conversation meta into contacts
	const mapWithMeta = contacts.map(c => {
		const meta = conversationsRaw.find((m: any) => String(m.id) === String(c.id));
		// Normalize fields from backend (handle lowercased aliases)
		const metaLastMessage = meta?.lastMessage ?? meta?.lastmessage;
		const metaLastMessageTime = meta?.lastMessageTime ?? meta?.lastmessagetime ?? meta?.last_message_time;
		const metaUnread = meta?.unreadCount ?? meta?.unreadcount ?? 0;
		if (metaLastMessage) {
			console.log(`[contacts.service] Merged row: ${c.first_name} ${c.last_name} | lastMessage="${String(metaLastMessage).substring(0, 40)}..."`);
		}
		return {
			...c,
			lastMessage: metaLastMessage ?? c.lastMessage,
			lastMessageTime: metaLastMessageTime ?? c.lastMessageTime,
			unreadCount: metaUnread ?? c.unreadCount ?? 0,
		};
	});
	const result = { contacts: mapWithMeta, conversations: mapWithMeta };
	
	// Cache the result
	cache.set(cacheKey, { data: result, timestamp: Date.now() });
	
	// Clean up cache if needed
	cleanupCache();
	
	return result;
}

// Invalidate cache when new messages are sent
export function invalidateContactsCache(): void {
	cache.clear();
	console.log('🗑️ Contacts cache cleared');
}


