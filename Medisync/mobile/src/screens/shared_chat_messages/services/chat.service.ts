import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { getApiUrl, getSocketUrl } from '../../../utils/networkConfig';
import type { Message } from '../types/chat.types';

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

export async function fetchMessages(otherUserId: string, page: number = 1, limit: number = 50): Promise<{ messages: Message[], pagination: any }> {
	const token = await getToken();
	if (!token) return { messages: [], pagination: { hasMore: false } };
	
	const res = await axios.get(getApiUrl(`/chat/messages/${otherUserId}`), {
		headers: { Authorization: `Bearer ${token}` },
		params: { page, limit }
	});
	
	const data = res.data;
	const messages = Array.isArray(data.messages) ? data.messages : [];
	console.log('[fetchMessages] RAW:', messages.map((m: any) => ({id: m.id, sender: m.sender_id ?? m.senderId, receiver: m.receiver_id ?? m.receiverId, content: m.content})));
	
	return {
		messages: messages.map((m: any) => ({
			id: String(m.id),
			senderId: String(m.sender_id ?? m.senderId),
			receiverId: String(m.receiver_id ?? m.receiverId),
			content: m.content ?? m.messageText,
			timestamp: (m.created_at ?? m.timestamp ?? m.sent_at),
			isRead: Boolean(m.is_read ?? m.isRead),
			status: 'read',
		})),
		pagination: data.pagination || { hasMore: false }
	};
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


