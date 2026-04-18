import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Box, Typography, Stack, IconButton, Divider, alpha, Button, Avatar, Chip, Grid } from '@mui/material';
import { 
  X, Calendar as CalendarIcon, Users, ArrowRight, ArrowLeft, 
  Phone, Mail, FileText, Play, CheckCircle 
} from 'lucide-react';
import { type DoctorAppointment, STATUS_UI_CONFIG } from '../brain/types';
import { getSubtle } from './glassStyles';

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
      // Largo Logic: If only 1 appointment, jump straight to details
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
    const patient = selectedApt.patientInfo;
    const ui = STATUS_UI_CONFIG[selectedApt.status] || { color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', label: selectedApt.status };

    return (
      <Box sx={{ 
        p: 3, 
        flex: 1, 
        overflowY: 'auto',
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
        '&::-webkit-scrollbar-thumb': { bgcolor: subtle(0.12), borderRadius: 10 }
      }}>
        <Stack spacing={4}>
           {/* Patient Hero */}
           <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
             <Avatar sx={{ 
               width: 70, height: 70, 
               bgcolor: alpha(ui.color, 0.1), color: ui.color,
               fontWeight: 900, fontSize: '1.4rem', border: `2px solid ${alpha(ui.color, 0.2)}`
             }}>
               {patient.name.charAt(0)}
             </Avatar>
             <Box>
               <Chip 
                 label={ui.label} 
                 size="small"
                 sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 900, fontSize: '0.6rem', mb: 1 }}
               />
               <Typography variant="h5" sx={{ fontWeight: 950, fontFamily: 'Outfit, sans-serif' }}>{patient.name}</Typography>
             </Box>
           </Stack>

           <Grid container spacing={3}>
             <Grid xs={6}>
               <Stack spacing={2.5}>
                 <Box>
                   <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 0.5, letterSpacing: 1 }}>TIME & DATE</Typography>
                   <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                     <CalendarIcon size={14} color="#8b5cf6" />
                     <Typography variant="body2" sx={{ fontWeight: 800 }}>{selectedApt.time} • {selectedApt.date}</Typography>
                   </Stack>
                 </Box>
                 <Box>
                   <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 0.5, letterSpacing: 1 }}>OVERVIEW</Typography>
                   <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                     {patient.age}Y • {patient.gender} • {patient.bloodType}
                   </Typography>
                 </Box>
               </Stack>
             </Grid>
             <Grid xs={6}>
               <Box>
                 <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 900, display: 'block', mb: 1, letterSpacing: 1 }}>CONTACT</Typography>
                 <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Phone size={14} color={subtle(0.4)} />
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>{patient.phone}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Mail size={14} color={subtle(0.4)} />
                      <Typography variant="caption" sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>{patient.email}</Typography>
                    </Stack>
                 </Stack>
               </Box>
             </Grid>
           </Grid>

           <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: subtle(0.04), border: `1px solid ${subtle(0.08)}` }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 950, display: 'block', mb: 1, letterSpacing: 1 }}>REASON FOR VISIT</Typography>
              <Stack direction="row" spacing={1.5}>
                <FileText size={18} color={ui.color} />
                <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.6 }}>{selectedApt.reason}</Typography>
              </Stack>
           </Box>

           <Divider sx={{ borderStyle: 'dashed' }} />

           <Stack direction="row" spacing={2}>
              {selectedApt.status === 'READY' || selectedApt.status === 'APPROVED' ? (
                <Button 
                  fullWidth variant="contained" 
                  startIcon={<Play size={18} fill="currentColor" />}
                  onClick={() => onStartSession(selectedApt.id)}
                  sx={{ 
                    py: 1.5, borderRadius: 3, fontWeight: 900, bgcolor: 'primary.main',
                    fontFamily: 'Outfit, sans-serif'
                  }}
                >
                  START SESSION
                </Button>
              ) : selectedApt.status === 'IN_PROGRESS' || selectedApt.status === 'SERVING' ? (
                <Button 
                  fullWidth variant="contained" 
                  startIcon={<CheckCircle size={18} fill="currentColor" />}
                  onClick={() => onEndSession(selectedApt.id)}
                  sx={{ 
                    py: 1.5, borderRadius: 3, fontWeight: 900, bgcolor: '#10b981',
                    fontFamily: 'Outfit, sans-serif'
                  }}
                >
                  COMPLETE
                </Button>
              ) : null}
              <Button 
                fullWidth 
                variant="outlined" 
                startIcon={<FileText size={18} />}
                sx={{ 
                  py: 1.5, borderRadius: 3, fontWeight: 900, fontFamily: 'Outfit, sans-serif',
                  color: 'primary.main', borderColor: alpha(subtle(1), 0.2)
                }}
                onClick={() => {
                  navigate(`/doctor/records?id=${patient.id}`);
                  onClose();
                }}
              >
                VIEW MEDICAL RECORDS
              </Button>
           </Stack>
        </Stack>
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
        maxWidth: 550, 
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
        position: 'relative'
      }}>
        {/* Multi-step Header */}
        {renderHeader()}

        {/* Dynamic Content */}
        {selectedApt ? renderDetailView() : renderListView()}

        {/* Footer info */}
        <Box sx={{ p: 3, pt: 1, textAlign: 'center' }}>
           <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, opacity: 0.5 }}>
             GSY Pharma Medical Suite • Calendar Detail View
           </Typography>
        </Box>
      </Box>
    </Modal>
  );
};
