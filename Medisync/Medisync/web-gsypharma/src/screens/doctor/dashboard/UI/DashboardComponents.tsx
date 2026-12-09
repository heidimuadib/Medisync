import React from 'react';
import { Box, Typography, Stack, Button } from '@mui/material';
import { Clock, ChevronRight, MessageSquare, ClipboardList, Calendar, Users } from 'lucide-react';

/**
 * Doctor dashboard panels (spec §4.10) — plain white, navy text, blue
 * only for the primary action. The 4 stat cards are one plain "Today"
 * list; status is plain text, never a pill; no per-stat colours.
 */

const surfaceSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
};

export const DoctorHero: React.FC<{ doctor: any, greeting: string, currentDate: string, isDark: boolean }> = ({ doctor, greeting, currentDate }) => {
  return (
    <Box sx={{ mb: 3, flexShrink: 0 }}>
      <Typography variant="body1" component="p" sx={{ fontWeight: 700 }}>
        {greeting}, {doctor.title} {doctor.lastName}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {currentDate} • {doctor.specialization} Unit
      </Typography>
    </Box>
  );
};

export const DoctorTodayList: React.FC<{ stats: any }> = ({ stats }) => {
  const items = [
    { label: 'Waiting', value: stats.waitingPatients },
    { label: 'Done', value: stats.queueDone },
    { label: 'Total today', value: stats.totalAppointments },
    { label: 'Completed', value: stats.completed },
  ];

  return (
    <Box sx={{ ...surfaceSx, p: 3, mb: 4, flexShrink: 0 }}>
      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
        Today
      </Typography>
      <Box component="ul" aria-label="Today" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {items.map((item) => (
          <Box
            component="li"
            key={item.label}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 2,
              py: 1,
              borderBottom: '1px solid #e2e8f0',
              '&:last-child': { borderBottom: 'none' },
            }}
          >
            <Typography>{item.label}</Typography>
            <Typography sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {item.value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export const NowServingPanel: React.FC<{ consultation: any, onEnd: () => void, onCallNext: () => void, isDark: boolean }> = ({ consultation, onEnd, onCallNext }) => {
  if (!consultation.active) {
    return (
      <Box sx={{ ...surfaceSx, p: 6, textAlign: 'center', borderStyle: 'dashed' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Ready for the next patient</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>Call the next patient from the queue to start consulting.</Typography>
        <Button
          variant="contained"
          size="large"
          onClick={onCallNext}
          sx={{ borderRadius: '6px', fontWeight: 800 }}
        >
          Call Next Patient
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ ...surfaceSx, p: 4 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, mb: 1 }}>
            Now serving
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>{consultation.patientName}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{consultation.age}Y • {consultation.gender} • Patient ID: {consultation.queueNumber}</Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>Consultation time</Typography>
          <Typography variant="h4" sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
            <Clock size={24} /> {consultation.duration}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ p: 3, borderRadius: '6px', border: '1px solid #e2e8f0', borderLeft: '4px solid #3b82f6', mb: 3 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1 }}>Reason for visit</Typography>
        <Typography variant="body1" sx={{ fontWeight: 600 }}>{consultation.reason}</Typography>
      </Box>

      <Stack direction="row" spacing={2}>
        <Button variant="contained" onClick={onEnd} sx={{ flex: 1, py: 1.5, borderRadius: '6px', fontWeight: 800, bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}>
          End Consultation
        </Button>
        <Button variant="outlined" sx={{ flex: 1, py: 1.5, borderRadius: '6px', fontWeight: 800 }}>
          Open Medical Record
        </Button>
      </Stack>
    </Box>
  );
};

export const TodaysAppointmentsPanel: React.FC<{ appointments: any[], isDark: boolean, onViewAll?: () => void }> = ({ appointments, onViewAll }) => {
  return (
    <Box sx={{ ...surfaceSx, p: 4 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Today&apos;s appointments</Typography>
        <Button size="small" onClick={onViewAll} endIcon={<ChevronRight size={16} />} sx={{ fontWeight: 700, textTransform: 'none' }}>View All</Button>
      </Stack>

      <Stack spacing={2} sx={{ maxHeight: 400, overflowY: 'auto', pr: 0.5 }}>
        {appointments.map((apt) => (
          <Box key={apt.id} sx={{ p: 2, borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ minWidth: 64 }}>
              <Typography variant="body2" sx={{ fontWeight: 800 }}>{apt.time}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{apt.patientName}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{apt.reason}</Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 700 }}>{apt.status}</Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

export const PendingQueuePanel: React.FC<{ queue: any[], onStart: (id: string) => void, isDark: boolean }> = ({ queue, onStart }) => {
  return (
    <Box sx={{ ...surfaceSx, p: 4, height: '100%' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Next in queue</Typography>
      <Stack spacing={2} sx={{ flex: 1, overflowY: 'auto', pr: 0.5 }}>
        {queue.length > 0 ? queue.map((p) => (
          <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{p.patientName}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{p.queueNumber}</Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onStart(p.id)}
              aria-label={`Start consultation with ${p.patientName}`}
              sx={{ borderRadius: '6px', fontWeight: 800, textTransform: 'none' }}
            >
              Start
            </Button>
          </Box>
        )) : (
          <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>Queue is empty.</Typography>
        )}
      </Stack>
    </Box>
  );
};

export const ClinicalToolsMenu: React.FC<{ isDark: boolean, onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const tools = [
    { label: 'Patient Records', icon: ClipboardList, path: '/doctor/records' },
    { label: 'Messages', icon: MessageSquare, path: '/doctor/messages' },
    { label: 'Schedule', icon: Calendar, path: '/doctor/appointments' },
    { label: 'Queue Ops', icon: Users, path: '/doctor/queue' },
  ];

  return (
    <Box sx={{ ...surfaceSx, p: 2 }}>
      <Box component="ul" aria-label="Clinical shortcuts" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {tools.map((t) => (
          <Box component="li" key={t.path} sx={{ borderBottom: '1px solid #e2e8f0', '&:last-child': { borderBottom: 'none' } }}>
            <Button
              fullWidth
              onClick={() => onNavigate(t.path)}
              startIcon={<t.icon size={18} />}
              sx={{ justifyContent: 'flex-start', py: 1.5, px: 2, color: 'text.primary', textTransform: 'none', fontWeight: 700, borderRadius: '6px' }}
            >
              {t.label}
            </Button>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
