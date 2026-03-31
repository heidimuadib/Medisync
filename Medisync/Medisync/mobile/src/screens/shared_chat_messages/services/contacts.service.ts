import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import type { Contact, ContactRole, ContactsResult } from '../types/chat.types';
import { cacheStorage } from '../../../utils/cacheStorage';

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
	} catch { }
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
	lastMessageSenderId: raw.lastMessageSenderId,
	sentViaStaffId: raw.sentViaStaffId ?? raw.sent_via_staff_id ?? raw.sentviastaffid, // Handle all possible casings
	unreadCount: Number(raw.unreadCount ?? 0),
	isOnline: !!raw.isOnline,
	lastSeen: raw.lastSeen,
	lastMessageSenderRole: raw.lastMessageSenderRole ?? raw.lastmessagesenderrole ?? raw.sender_role,
	conversation_id: raw.conversation_id // Add conversation_id for staff-patient pair identification
});

let globalCacheVersion = Date.now();

export type ContactsFetchOptions = {
	includePatients?: boolean;
	includeDoctors?: boolean;
	includeStaff?: boolean;
	selectedStaffId?: string; // Add this to force different cache keys per staff
	activeChatId?: string; // NEW: The ID of the currently open chat room
	currentUserId?: string; // Pass to avoid redundant /auth/me call
	conversationsOnly?: boolean; // Skip bulk /users/* calls, only fetch /conversations
};

export async function getCachedContacts(options: ContactsFetchOptions, page: number = 1, search?: string): Promise<ContactsResult | null> {
	const cacheKey = JSON.stringify({ options, page, search });

	// Check in-memory fast cache first
	const memCached = cache.get(cacheKey);
	if (memCached) {
		return memCached.data;
	}

	// Fallback to slower persistent disk storage
	try {
		const stringified = await cacheStorage.getItem(`contacts_cache_v3_${globalCacheVersion}_${cacheKey}`);
		if (stringified) {
			const diskCached = JSON.parse(stringified);
			// Hydrate memory cache so next read is instant
			cache.set(cacheKey, { data: diskCached, timestamp: Date.now() });
			return diskCached;
		}
	} catch (e) {
		// Ignore JSON/disk errors
	}
	return null;
}

export async function fetchContactsAndConversations(options: ContactsFetchOptions, page: number = 1, search?: string, force: boolean = false): Promise<ContactsResult> {
	const cacheKey = JSON.stringify({ options, page, search });
	const cached = cache.get(cacheKey);

	if (!force && cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
		return cached.data;
	}

	const token = await getToken();
	if (!token) return { contacts: [], conversations: [] };
	const headers = { headers: { Authorization: `Bearer ${token}` } } as const;

	// Use passed-in userId to skip the redundant /auth/me call
	const currentUserId: string | null = options.currentUserId || null;

	const requests: Promise<any>[] = [];
	const roles: ContactRole[] = [];

	// Skip bulk contact list fetches if only conversations are needed
	if (!options.conversationsOnly) {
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
	}

	const convReq = axios.get(getApiUrl(`/conversations${options.selectedStaffId ? `?selectedStaffId=${options.selectedStaffId}` : ''}`), headers).catch(() => ({ data: [] }));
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

	// Merge conversation meta into contacts
	const mapWithMeta = contacts.map(c => {
		const meta = conversationsRaw.find((m: any) => String(m.id) === String(c.id));
		// Normalize fields from backend (handle lowercased aliases)
		const metaLastMessage = meta?.lastMessage ?? meta?.lastmessage;
		const metaLastMessageTime = meta?.lastMessageTime ?? meta?.lastmessagetime ?? meta?.last_message_time;
		const metaLastMessageSenderId = meta?.lastMessageSenderId ?? meta?.lastmessagesenderid ?? meta?.last_message_sender_id;
		const metaSentViaStaffId = meta?.sentViaStaffId ?? meta?.sent_via_staff_id ?? meta?.sentviastaffid; // Handle all possible casings
		const metaUnread = meta?.unreadCount ?? meta?.unreadcount ?? 0;
		return {
			...c,
			lastMessage: metaLastMessage ?? c.lastMessage,
			lastMessageTime: metaLastMessageTime ?? c.lastMessageTime,
			lastMessageSenderId: metaLastMessageSenderId ?? c.lastMessageSenderId,
			sentViaStaffId: metaSentViaStaffId ?? c.sentViaStaffId, // NEW: Include sentViaStaffId
			unreadCount: Number(metaUnread ?? c.unreadCount ?? 0),
		};
	});
	// Prefer using backend conversations directly to ensure lastMessage is present
	const conversationsDirect: Contact[] = (Array.isArray(conversationsRaw) ? conversationsRaw : [])
		.filter((row: any) => {
			// CRITICAL: Filter out the current user from being their own conversation partner
			const partnerId = String(
				row.user_id ??
				row.userId ??
				row.user?.id ??
				row.id ??
				''
			);
			return !currentUserId || partnerId !== String(currentUserId);
		})
		.map((row: any) => {
			const roleFromRaw = String(row.role || 'PATIENT').toUpperCase() as ContactRole;
			const mapped = mapToContact(row, roleFromRaw);
			// Normalize backend field casings explicitly
			const lastMessage = row.lastMessage ?? row.lastmessage ?? row.content;
			const lastMessageTime = row.lastMessageTime ?? row.lastmessagetime ?? row.last_message_time ?? row.created_at;
			const lastMessageSenderId = row.lastMessageSenderId ?? row.lastmessagesenderid ?? row.last_message_sender_id ?? row.sender_id;
			const sentViaStaffId = row.sentViaStaffId ?? row.sent_via_staff_id ?? row.sentviastaffid;
			const unreadCount = Number(row.unreadCount ?? row.unreadcount ?? 0);
			return {
				...mapped,
				lastMessage: lastMessage ?? mapped.lastMessage,
				lastMessageTime: lastMessageTime ?? mapped.lastMessageTime,
				lastMessageSenderId: lastMessageSenderId ?? mapped.lastMessageSenderId,
				sentViaStaffId: sentViaStaffId ?? mapped.sentViaStaffId,
				unreadCount: Number(unreadCount ?? mapped.unreadCount ?? 0),
			} as Contact;
		});

	// Fallback to merged contacts when backend conversations are empty
	const conversationsOnly = conversationsDirect.length > 0
		? conversationsDirect
		: mapWithMeta.filter(c => {
			const lm = (c.lastMessage || '').toString().trim();
			return (lm.length > 0) || !!c.lastMessageTime;
		});

	const result = { contacts: mapWithMeta, conversations: conversationsOnly };

	// Cache the result in memory
	cache.set(cacheKey, { data: result, timestamp: Date.now() });

	// Cache the result to persistent disk asynchronously (no await needed, fire and forget)
	cacheStorage.setItem(`contacts_cache_v3_${globalCacheVersion}_${cacheKey}`, JSON.stringify(result)).catch(() => { });

	// Clean up cache if needed
	cleanupCache();

	return result;
}

// Invalidate cache when new messages are sent
export function invalidateContactsCache(): void {
	globalCacheVersion = Date.now();
	cache.clear();
}


