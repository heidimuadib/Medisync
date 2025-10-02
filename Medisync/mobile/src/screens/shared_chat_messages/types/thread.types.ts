export interface Thread {
  id: string;
  participants: string[];
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ThreadEvent {
  type: 'created' | 'updated' | 'deleted' | 'message';
  threadId: string;
  timestamp: string;
}
