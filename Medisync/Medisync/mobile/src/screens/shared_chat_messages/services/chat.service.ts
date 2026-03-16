import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { getApiUrl, getSocketUrl } from '../../../utils/networkConfig';
import type { Message } from '../types/chat.types';
import { cacheStorage } from '../../../utils/cacheStorage';

const getToken = async (): Promise<string | null> => {
	// Try localStorage first (web)
	if (typeof window !== 'undefined' && (window as any).localStorage) {
		try {
			return localStorage.getItem('access_token') || localStorage.getItem('token');
		} catch {
			return null;
		}
	}

	// Then try SecureStore (native)
	try {
		const SecureStore: any = await import('expo-secure-store');
		const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
		if (typeof getItemAsync === 'function') {
			return (await getItemAsync('access_token')) || (await getItemAsync('token'));
		}
	} catch { }

	return null;
};

// HTTP API for sending messages with clean structure
export async function sendMessageViaAPI(data: {
	receiverId: string;
	messageText: string;
	sentViaStaffId?: string;
}): Promise<any> {
	const token = await getToken();
	if (!token) throw new Error('No authentication token');

	const payload = {
		receiver_id: data.receiverId,
		content: data.messageText,
		sent_via_staff_id: data.sentViaStaffId, // Clean structure - only this field
	};

	try {
		const response = await axios.post(getApiUrl('/chat/messages'), payload, {
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error('Failed to send message via API:', error);
		throw error;
	}
}

export async function getCachedMessages(otherUserId: string, page: number = 1, limit: number = 50, sentViaStaffId?: string): Promise<{ messages: Message[], pagination: any } | null> {
	const cacheKey = `messages_cache_${otherUserId}_${page}_${limit}_${sentViaStaffId || ''}`;
	try {
		const stringified = await cacheStorage.getItem(cacheKey);
		if (stringified) {
			return JSON.parse(stringified);
		}
	} catch (e) {
		// Ignore JSON/disk errors
	}
	return null;
}

export async function fetchMessages(otherUserId: string, page: number = 1, limit: number = 50, sentViaStaffId?: string): Promise<{ messages: Message[], pagination: any }> {
	const token = await getToken();
	if (!token) return { messages: [], pagination: { hasMore: false } };

	const params: any = { page, limit };
	if (sentViaStaffId) {
		params.sentViaStaffId = sentViaStaffId;
	}

	const res = await axios.get(getApiUrl(`/chat/messages/${otherUserId}`), {
		headers: { Authorization: `Bearer ${token}` },
		params
	});

	const data = res.data;
	console.log('🔍 fetchMessages raw data', JSON.stringify(data)?.slice(0, 500));
	// Backend should return { messages: [...] }, but add safe fallbacks in case shape changes
	let messages: any[] = [];
	if (Array.isArray(data?.messages)) {
		messages = data.messages;
	} else if (Array.isArray(data)) {
		messages = data; // direct array response fallback
	} else if (Array.isArray((data as any)?.data?.messages)) {
		messages = (data as any).data.messages; // nested data.messages fallback
	}
	console.log('🔍 fetchMessages parsed messages count', messages.length);
	if (messages.length > 0) {
		console.log('🔍 fetchMessages first message sample', JSON.stringify(messages[0], null, 2)?.slice(0, 300));
	}

	const result = {
		messages: messages.map((m: any) => {
			// Get timestamp from various possible fields
			let timestamp = m.created_at ?? m.timestamp ?? m.sent_at;

			// Ensure timestamp is in ISO string format
			if (timestamp) {
				try {
					if (timestamp instanceof Date) {
						timestamp = timestamp.toISOString();
					} else if (typeof timestamp === 'string') {
						// Validate it's a valid date string
						const date = new Date(timestamp);
						if (!isNaN(date.getTime())) {
							timestamp = date.toISOString();
						} else {
							timestamp = new Date().toISOString(); // Fallback to current time
						}
					} else {
						timestamp = new Date().toISOString(); // Fallback to current time
					}
				} catch (error) {
					timestamp = new Date().toISOString(); // Fallback to current time
				}
			} else {
				// No timestamp provided, use current time
				timestamp = new Date().toISOString();
			}

			const computedIsRead = Boolean(m.is_read ?? m.isRead);
			return {
				id: String(m.id),
				senderId: String(m.sender_id ?? m.senderId),
				receiverId: String(m.recipient_user_id ?? m.receiver_id ?? m.receiverId),
				content: m.content ?? m.messageText,
				imageUrl: m.image_url ?? m.imageUrl,
				videoUrl: m.video_url ?? m.videoUrl,
				fileUrl: m.file_url ?? m.fileUrl,
				fileName: m.file_name ?? m.fileName,
				audioUrl: m.audio_url ?? m.audioUrl,
				duration: m.duration,
				timestamp: timestamp,
				isRead: computedIsRead,
				status: (computedIsRead ? 'read' : 'delivered') as 'read' | 'delivered',
				senderName: m.sender_name ?? m.senderName,
				senderAvatar: m.sender_avatar ?? m.senderAvatar,
				senderRole: m.sender_role?.toUpperCase(),
				// Clean structure - only sent_via_staff_id from messages table
				sentViaStaffId: m.sent_via_staff_id,
				recipientRole: m.recipient_role, // from message_recipients join
				isEdited: Boolean(m.is_edited),
				lastEditedAt: m.last_edited_at,
			};
		}),
		pagination: data.pagination || { hasMore: false }
	};

	// Save to persistent cache fire-and-forget
	const cacheKey = `messages_cache_${otherUserId}_${page}_${limit}_${sentViaStaffId || ''}`;
	cacheStorage.setItem(cacheKey, JSON.stringify(result)).catch(() => { });

	return result;
}

// Legacy function for backward compatibility
export async function fetchMessagesLegacy(otherUserId: string): Promise<Message[]> {
	const result = await fetchMessages(otherUserId, 1, 50);
	return result.messages;
}

export async function createSocket(): Promise<Socket | null> {
	const token = await getToken();
	if (!token) return null;
	return io(getSocketUrl(), { auth: { token } });
}

export function buildRoomId(a: string | number, b: string | number): string {
	const sorted = [String(a), String(b)].sort();
	return `chat_${sorted[0]}_${sorted[1]}`;
}

// Soft delete for me
export async function deleteMessageForMe(messageId: string): Promise<void> {
	const token = await getToken();
	if (!token) throw new Error('No authentication token');
	await axios.delete(getApiUrl(`/chat/messages/${messageId}/me`), {
		headers: { Authorization: `Bearer ${token}` }
	});
}

// Edit message (sender only)
export async function editMessage(messageId: string, content: string): Promise<void> {
	const token = await getToken();
	if (!token) throw new Error('No authentication token');
	await axios.put(getApiUrl(`/chat/messages/${messageId}`), { content }, {
		headers: { Authorization: `Bearer ${token}` }
	});
}

// Soft delete for everyone (sender only)
export async function deleteMessageForEveryone(messageId: string): Promise<void> {
	const token = await getToken();
	if (!token) throw new Error('No authentication token');
	await axios.delete(getApiUrl(`/chat/messages/${messageId}/everyone`), {
		headers: { Authorization: `Bearer ${token}` }
	});
}

/**
 * NEW: Clear both memory and disk cache for a specific conversation
 * to prevent seeing "silhouettes" of deleted messages.
 */
export async function invalidateMessagesCache(otherUserId: string): Promise<void> {
	try {
		// Wipe first 5 pages of cache just to be thorough for recently viewed stuff
		const pages = [1, 2, 3, 4, 5];
		const limits = [25, 50];
		const staffOptions = ['', 'undefined']; // various keys

		const keys: string[] = [];
		pages.forEach(p => {
			limits.forEach(l => {
				staffOptions.forEach(s => {
					keys.push(`messages_cache_${otherUserId}_${p}_${l}_${s}`);
				});
			});
		});

		await Promise.all(keys.map(k => cacheStorage.removeItem(k)));
	} catch (e) {
		console.error('Failed to invalidate messages cache:', e);
	}
}
