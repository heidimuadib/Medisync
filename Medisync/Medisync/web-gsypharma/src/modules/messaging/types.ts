/**
 * Messaging Module — Type Definitions
 * Shared across Patient, Staff, and Doctor portals.
 */

export type UserRole = 'PATIENT' | 'STAFF' | 'DOCTOR';

export interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface Conversation {
  id: string;                    // user_id of the conversation partner
  email?: string;
  role: UserRole;
  name: string;
  first_name: string;
  last_name: string;
  profile_picture_url?: string | null;
  lastMessage: string;
  lastMessageTime: string | null;
  lastMessageSenderId?: string;
  lastMessageSenderRole?: string;
  lastMessageImageUrl?: string | null;
  lastMessageAudioUrl?: string | null;
  lastMessageFileUrl?: string | null;
  sentViaStaffId?: string | null;
  unreadCount: number;
  roomId?: string | null;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_role?: string;
  content: string;
  image_url?: string | null;
  audio_url?: string | null;
  video_url?: string | null;
  file_url?: string | null;
  file_name?: string | null;
  created_at: string;
  updated_at?: string;
  is_read?: boolean;
  is_deleted?: boolean;
  is_edited?: boolean;
  sent_via_staff_id?: string | null;
  sent_by_doctor_id?: string | null;
  sender_name?: string;
  sender_profile_picture?: string | null;
  call_log?: {
    type: 'audio' | 'video';
    status: 'ended' | 'missed' | 'rejected';
    duration?: number;
  };
}

export type FilterTab = 'all' | 'patients' | 'staff' | 'doctors';

export interface MessagingState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: ChatMessage[];
  loading: boolean;
  messagesLoading: boolean;
  search: string;
  filterTab: FilterTab;
  totalUnread: number;
}
