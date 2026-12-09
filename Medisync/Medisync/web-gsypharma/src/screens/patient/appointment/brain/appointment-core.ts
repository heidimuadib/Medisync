export interface Appointment {
  id: string;
  doctorName: string;
  specialization: string;
  doctorAvatar?: string;
  date: string;
  time: string;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  reason?: string;
  notes?: string;
  type: 'VIRTUAL' | 'IN_PERSON';
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  available: boolean;
  avatar: string;
  /** Only when the API returns one — never an invented fallback. */
  location?: string;
  /** Only when the API returns one — never an invented fallback. */
  bio?: string;
}

export const STATUS_CONFIG: Record<string, { label: string, color: string, bg: string }> = {
  PENDING: { label: 'Pending', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
  APPROVED: { label: 'Approved', color: '#3b82f6', bg: 'rgba(59,130,246,0.08)' },
  COMPLETED: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
  CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },
  NO_SHOW: { label: 'No Show', color: '#64748b', bg: 'rgba(100,116,139,0.08)' },
};

/**
 * Format an appointment date for display. Date-only values are parsed as
 * local midnight so the day never shifts with the timezone; full ISO
 * datetimes are parsed as-is. The time is shown only when the value
 * actually carries one (a date-only value has no time to show).
 */
export const formatAppointmentDate = (dateStr: string) => {
  const parsed = dateStr.includes('T') ? new Date(dateStr) : new Date(`${dateStr}T00:00:00`);
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatAppointmentTime = (dateStr: string) => {
  if (!dateStr.includes('T')) return '';
  const parsed = new Date(dateStr);
  if (parsed.getHours() === 0 && parsed.getMinutes() === 0) return '';
  return parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const SPECIALTIES = ['All', 'Cardiologist', 'General Physician', 'Dermatologist', 'Neurologist', 'Pediatrician'];
