export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: Date;
  isRead: boolean;
}

export type FormatTimestamp = (timestamp: Date) => string;
