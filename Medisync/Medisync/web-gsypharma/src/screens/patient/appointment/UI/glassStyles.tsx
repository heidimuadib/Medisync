import React from 'react';
import { Clock, CheckCircle, XCircle, AlertCircle, PlayCircle } from 'lucide-react';

export const getGlassStyle = (isDark: boolean) => ({
  background: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.65)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.2)'}`,
  borderRadius: 5,
  boxShadow: isDark 
    ? '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.05)' 
    : '0 8px 32px rgba(148, 163, 184, 0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
});

export const getSubtle = (isDark: boolean, o: number) => isDark ? `rgba(255,255,255,${o})` : `rgba(0,0,0,${o})`;

export const getStatusIcon = (status: string) => {
  switch (status) {
    case 'PENDING': return <Clock size={14} />;
    case 'APPROVED': return <CheckCircle size={14} />;
    case 'COMPLETED': return <CheckCircle size={14} />;
    case 'CANCELLED': return <XCircle size={14} />;
    case 'NO_SHOW': return <AlertCircle size={14} />;
    case 'READY': return <PlayCircle size={14} />;
    default: return <Clock size={14} />;
  }
};
