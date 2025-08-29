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
}

export type FormatTimeAgo = (timestamp: string) => string;
