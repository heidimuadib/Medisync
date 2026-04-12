import { alpha } from '@mui/material';

export const getGlassCard = (isDark: boolean) => ({
  background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.55)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(255,255,255,0.7)',
  borderRadius: 6,
  boxShadow: isDark
    ? '0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03)'
    : '0 8px 32px rgba(148,163,184,0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.3s ease',
});

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  PENDING:   { label: 'Pending',   color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', icon: 'Clock' },
  APPROVED:  { label: 'Approved',  color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', icon: 'CheckCircle' },
  COMPLETED: { label: 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.08)', icon: 'UserCheck' },
  CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: 'rgba(239,68,68,0.08)', icon: 'XCircle' },
  NO_SHOW:   { label: 'No Show',   color: '#64748b', bg: 'rgba(100,116,139,0.08)', icon: 'AlertCircle' },
  REJECTED:  { label: 'Rejected',  color: '#ef4444', bg: 'rgba(239,68,68,0.08)', icon: 'XCircle' },
};
