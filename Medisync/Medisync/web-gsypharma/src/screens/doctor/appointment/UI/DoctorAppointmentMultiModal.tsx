import React, { useState, useEffect } from 'react';
import { Modal, Box, Typography, Stack, IconButton, Divider } from '@mui/material';
import {
  X, Users, ArrowRight, ArrowLeft
} from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { ConsultationPanel } from './ConsultationPanel';

/**
 * Doctor appointment day modal (spec §4.12) — plain white dialog. List
 * rows are plain; status is plain text. The consultation panel keeps
 * its fields.
 */

const subtle = (o: number) => `rgba(15, 23, 42, ${o})`;

interface Props {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  appointments: DoctorAppointment[];
  onStartSession: (id: string) => void;
  onEndSession: (id: string) => void;
  isDark: boolean;
}

export const DoctorAppointmentMultiModal: React.FC<Props> = ({
  open,
  onClose,
  date,
  appointments,
  onStartSession,
  onEndSession,
  isDark
}) => {
  const [selectedAptId, setSelectedAptId] = useState<string | null>(null);

  // Reset selection when modal opens/closes
  useEffect(() => {
    if (!open) {
      setSelectedAptId(null);
    } else if (appointments.length === 1) {
      setSelectedAptId(appointments[0].id);
    }
  }, [open, appointments]);

  const selectedApt = appointments.find(a => a.id === selectedAptId) || null;

  const formattedDate = date?.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }) || '';

  const renderHeader = () => (
    <Box sx={{ p: 3, pb: 2, position: 'relative' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          {selectedApt && (
            <IconButton
              onClick={() => setSelectedAptId(null)}
              aria-label="Back to daily schedule"
              sx={{ mt: -0.5, bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}
            >
              <ArrowLeft size={20} />
            </IconButton>
          )}
          <Box>
            <Typography variant="body2" sx={{
              color: 'primary.main',
              fontWeight: 800,
              fontSize: '0.7rem'
            }}>
              {selectedApt ? 'Appointment details' : 'Daily schedule'}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              {selectedApt
                ? new Date(selectedApt.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                : formattedDate}
            </Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} aria-label="Close" sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
          <X size={20} />
        </IconButton>
      </Stack>

      {!selectedApt && (
        <Stack direction="row" spacing={2} sx={{ mt: 2, mb: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', bgcolor: subtle(0.04), px: 1.5, py: 0.5, borderRadius: '6px' }}>
            <Users size={14} color={subtle(0.6)} />
            <Typography variant="body2" sx={{ fontWeight: 800 }}>{appointments.length} Patients</Typography>
          </Stack>
        </Stack>
      )}
      <Divider sx={{ mt: 2, borderStyle: 'dashed' }} />
    </Box>
  );

  const renderListView = () => (
    <Box sx={{
      p: 3,
      flex: 1,
      overflowY: 'auto',
      '&::-webkit-scrollbar': { width: 5 },
      '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
      '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.12), borderRadius: 10 }
    }}>
      {appointments.length === 0 ? (
        <Box sx={{ py: 6, textAlign: 'center' }}>
          <Users size={40} color={subtle(0.1)} style={{ marginBottom: 16 }} />
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 800 }}>No patients scheduled for this day.</Typography>
        </Box>
      ) : (
        <Stack spacing={2}>
          {appointments.map((apt) => {
            const ui = STATUS_UI_CONFIG[apt.status] || { label: apt.status, color: '#475569', bg: 'rgba(71,85,105,0.12)' };
            return (
              <Box
                key={apt.id}
                onClick={() => setSelectedAptId(apt.id)}
                sx={{
                  p: 2.5,
                  borderRadius: '6px',
                  bgcolor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                  '&:hover': {
                    borderColor: '#3b82f6',
                    bgcolor: '#f8fafc',
                  }
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 900, fontSize: '1rem', mb: 0.5 }}>{apt.patientName}</Typography>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>{ui.label}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>{apt.time}</Typography>
                    </Stack>
                  </Box>
                  <IconButton sx={{ bgcolor: subtle(0.04) }} size="small" aria-label={`Open ${apt.patientName}`}>
                    <ArrowRight size={18} />
                  </IconButton>
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );

  const renderDetailView = () => {
    if (!selectedApt) return null;
    return (
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <ConsultationPanel
          appointment={selectedApt}
          onStart={onStartSession}
          onEnd={onEndSession}
          isDark={isDark}
        />
      </Box>
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
    >
      <Box sx={{
        width: '100%',
        maxWidth: selectedApt ? 850 : 500,
        height: '75vh',
        bgcolor: '#ffffff',
        borderRadius: '6px',
        border: '1px solid #e2e8f0',
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
        outline: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {renderHeader()}
        {selectedApt ? renderDetailView() : renderListView()}
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
            GSY Pharma Medical Suite
          </Typography>
        </Box>
      </Box>
    </Modal>
  );
};
