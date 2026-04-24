import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Box, Typography, Stack, IconButton, Divider, alpha, Button, Avatar, Chip, Grid } from '@mui/material';
import { 
  X, Calendar as CalendarIcon, Users, ArrowRight, ArrowLeft
} from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { getSubtle } from './glassStyles';
import { ConsultationPanel } from './ConsultationPanel';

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
  const subtle = (o: number) => getSubtle(isDark, o);
  const navigate = useNavigate();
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
                sx={{ mt: -0.5, bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}
              >
                <ArrowLeft size={20} />
              </IconButton>
            )}
            <Box>
                <Typography variant="caption" sx={{ 
                  color: 'primary.main', 
                  fontWeight: 900, 
                  letterSpacing: 1.5, 
                  textTransform: 'uppercase',
                  fontSize: '0.7rem'
                }}>
                  {selectedApt ? 'Appointment Details' : 'Daily Schedule'}
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 950, fontFamily: 'Outfit, sans-serif', letterSpacing: -0.5 }}>
                  {selectedApt ? selectedApt.patientName : formattedDate}
                </Typography>
            </Box>
         </Stack>
         <IconButton onClick={onClose} sx={{ bgcolor: subtle(0.04), '&:hover': { bgcolor: subtle(0.08) } }}>
           <X size={20} />
         </IconButton>
      </Stack>
      
      {!selectedApt && (
        <Stack direction="row" spacing={2} sx={{ mt: 2, mb: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', bgcolor: subtle(0.04), px: 1.5, py: 0.5, borderRadius: 2 }}>
             <Users size={14} color={subtle(0.6)} />
             <Typography variant="caption" sx={{ fontWeight: 800 }}>{appointments.length} Patients</Typography>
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
            const ui = STATUS_UI_CONFIG[apt.status] || { color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' };
            return (
              <Box
                key={apt.id}
                onClick={() => setSelectedAptId(apt.id)}
                sx={{
                  p: 2.5,
                  borderRadius: 5,
                  bgcolor: isDark ? 'rgba(30, 41, 59, 0.4)' : 'rgba(255, 255, 255, 0.8)',
                  border: `1px solid ${subtle(0.08)}`,
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  position: 'relative',
                  overflow: 'hidden',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    bgcolor: isDark ? 'rgba(51, 65, 85, 0.6)' : 'white',
                    boxShadow: '0 12px 30px -10px rgba(0,0,0,0.2)',
                    borderColor: alpha(ui.color, 0.4)
                  }
                }}
              >
                <Box sx={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, bgcolor: ui.color }} />
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 900, fontSize: '1rem', mb: 0.5 }}>{apt.patientName}</Typography>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                       <Chip 
                         label={apt.status} 
                         size="small" 
                         sx={{ 
                            bgcolor: ui.bg, color: ui.color, fontWeight: 900, 
                            fontSize: '0.6rem', height: 20, cursor: 'pointer' 
                         }} 
                       />
                       <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>{apt.time}</Typography>
                    </Stack>
                  </Box>
                  <IconButton sx={{ bgcolor: subtle(0.04) }} size="small">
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
        maxWidth: selectedApt ? 1000 : 550, 
        height: '85vh',
        bgcolor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(30px)',
        borderRadius: 6,
        border: `1px solid ${subtle(0.1)}`,
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        outline: 'none',
        overflow: 'hidden',
        position: 'relative',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
      }}>
        {renderHeader()}
        {selectedApt ? renderDetailView() : renderListView()}
        <Box sx={{ p: 2, textAlign: 'center' }}>
           <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, opacity: 0.5 }}>
             GSY Pharma Medical Suite • Console Workflow
           </Typography>
        </Box>
      </Box>
    </Modal>
  );
};
