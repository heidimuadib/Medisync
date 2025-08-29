export interface DesktopDoctor {
  first_name: string;
  last_name: string;
  specialization: string;
}

export interface DesktopMessage {
  id: string;
  content: string;
  sender_id: string;
  timestamp: string; // ISO string
}

export type FormatTime = (timestamp: string) => string;
export type FormatDate = (timestamp: string) => string;
