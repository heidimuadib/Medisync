export type CallType = 'audio' | 'video';

export interface CallParticipant {
  id: string;
  name: string;
  avatarUrl?: string;
  isMuted?: boolean;
  isVideoEnabled?: boolean;
  isSpeakerOn?: boolean;
}

export interface CallState {
  callId: string;
  type: CallType;
  participants: CallParticipant[];
  startedAt: string;
  endedAt?: string;
  isActive: boolean;
}

export interface CallEvent {
  type: 'joined' | 'left' | 'muted' | 'unmuted' | 'videoEnabled' | 'videoDisabled' | 'speakerToggled';
  participantId: string;
  timestamp: string;
}
