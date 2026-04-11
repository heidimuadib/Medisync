export interface QueueEntry {
  id: string;
  queueNumber: number;
  status: string;
  type: string;
  reasonForVisit?: string;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  createdAt: string;
  patient: {
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    address?: string;
    relationshipToUser?: string;
  };
  doctor: {
    firstName: string;
    lastName: string;
    specialization?: string;
  };
}

export const STATUS_COLORS: Record<string, { color: string; bg: string; glow: string }> = {
  WAITING:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  glow: 'rgba(245,158,11,0.25)' },
  ARRIVED:   { color: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  glow: 'rgba(59,130,246,0.25)' },
  CALLING:   { color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)',  glow: 'rgba(139,92,246,0.25)' },
  SERVING:   { color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   glow: 'rgba(239,68,68,0.25)' },
  DONE:      { color: '#10b981', bg: 'rgba(16,185,129,0.08)',  glow: 'rgba(16,185,129,0.25)' },
  SKIPPED:   { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
  NO_SHOW:   { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
  CANCELLED: { color: '#64748b', bg: 'rgba(100,116,139,0.08)', glow: 'rgba(100,116,139,0.15)' },
};

export const getStatusStyle = (status: string) =>
  STATUS_COLORS[status?.toUpperCase()] || STATUS_COLORS.SKIPPED;
