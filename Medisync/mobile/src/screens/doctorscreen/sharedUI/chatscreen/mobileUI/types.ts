export type SendStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type ChatMessage = {
  id: string;
  senderId: string;
  content: string;
  timestamp: string | Date;
  isRead?: boolean;
  status?: SendStatus;
};

export type FormatTime = (ts: string | Date) => string;
export type FormatDate = (ts: string | Date) => string;


