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
	sentViaStaffId?: string; // NEW: Staff account message is sent through (for doctor->staff->patient filtering)
	unreadCount?: number;
	isOnline?: boolean;
	lastSeen?: string;
	lastMessageSenderRole?: string; // NEW: Role of the last message sender
	conversation_id?: string; // Unique identifier for staff-patient conversation pairs
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
	id: string;
	senderId: string;
	receiverId: string;
	content: string;
	imageUrl?: string; // URL of attached image
	videoUrl?: string; // URL of attached video
	fileUrl?: string; // URL of attached document
	fileName?: string; // Original name of the document
	audioUrl?: string; // URL of attached audio/voice message
	duration?: number; // Duration of audio in seconds
	timestamp: string; // ISO string
	isRead: boolean;
	status?: MessageStatus;
	senderName?: string; // Name of the sender
	senderAvatar?: string; // Profile picture URL of the sender
	senderRole?: string; // NEW: Role of the sender
	// Clean structure - only sent_via_staff_id from messages table
	sentViaStaffId?: string; // Staff account message is sent through (if doctor sent via staff)
	sentByDoctorId?: string; // Doctor who authored the message (if sent via staff)
	recipientRole?: 'doctor' | 'staff' | 'patient'; // Role of the recipient (from message_recipients)
	isEdited?: boolean;
	lastEditedAt?: string;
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
	// Doctor messaging via staff fields
	sentViaStaffId?: string; // Staff account message is sent through
	sentByDoctorId?: string; // Doctor who authored the message
}
