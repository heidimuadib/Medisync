import React from 'react';
import { Clock, CheckCircle, XCircle, AlertCircle, PlayCircle } from 'lucide-react';

/**
 * Shared surface styles for the patient appointment screens — solid white
 * (spec §3). Replaces the old glassStyles shim: same import path shape,
 * no translucency, no blur, no colour wash.
 */
export const panelSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
};

export const subtle = (o: number) => `rgba(15, 23, 42, ${o})`;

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
