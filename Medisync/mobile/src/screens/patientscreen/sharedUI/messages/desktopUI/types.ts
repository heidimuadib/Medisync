export interface DesktopDoctor {
  id: string;
  first_name: string;
  last_name: string;
  specialization: string;
  lastMessage?: string;
  lastMessageTime?: string;
}

export type FormatLastMessageTime = (timestamp?: string) => string;
