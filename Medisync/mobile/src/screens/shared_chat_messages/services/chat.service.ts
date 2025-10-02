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

export async function fetchMessages(otherUserId: string): Promise<Message[]> {
	const token = await getToken();
	if (!token) return [];
	const res = await axios.get(getApiUrl(`/chat/messages/${otherUserId}`), {
		headers: { Authorization: `Bearer ${token}` },
	});
	const data = Array.isArray(res.data) ? res.data : [];
	return data.map((m: any) => ({
		id: m.id,
		senderId: m.sender_id ?? m.senderId,
		receiverId: m.receiver_id ?? m.receiverId,
		content: m.content ?? m.messageText,
		timestamp: m.created_at ?? m.timestamp ?? m.sent_at,
		isRead: Boolean(m.is_read ?? m.isRead),
		status: 'read',
	}));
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


