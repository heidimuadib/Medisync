// Shared normalized types for chat/messages across roles

export type ContactRole = 'PATIENT' | 'DOCTOR' | 'STAFF';

export interface Contact {
	id: string;
	first_name: string;
	last_name: string;
	email: string;
	role: ContactRole;
	specialization?: string;
	profile_picture_url?: string;
	// Conversation meta (optional)
	lastMessage?: string;
	lastMessageTime?: string; // ISO string
	lastMessageSenderId?: string; // ID of who sent the last message
	unreadCount?: number;
	isOnline?: boolean;
	lastSeen?: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
	id: string;
	senderId: string;
	receiverId: string;
	content: string;
	timestamp: string; // ISO string
	isRead: boolean;
	status?: MessageStatus;
	senderName?: string; // Name of the sender
	senderAvatar?: string; // Profile picture URL of the sender
}

export interface RoleConfig {
	// Determines which contacts to show for the current user role
	includePatients?: boolean;
	includeDoctors?: boolean;
	includeStaff?: boolean;
}

export interface ContactsResult {
	contacts: Contact[];
	conversations: Contact[]; // a subset of contacts with lastMessage info
}

export interface SendMessagePayload {
	receiverId: string;
	messageText: string;
}
