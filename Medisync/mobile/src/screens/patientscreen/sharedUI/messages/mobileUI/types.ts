export interface DoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline: boolean;
  lastSeen?: string;
  profile_picture_url?: string;
}

export type FormatTimeAgo = (timestamp: string) => string;
