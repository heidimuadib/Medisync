import React from 'react';
import { Box, Typography, Stack, Button, IconButton, Chip, Avatar, Grid } from '@mui/material';
import { Play, CheckCircle, Clock, Users, Calendar, Activity, ChevronRight, MessageSquare, ClipboardList, Stethoscope } from 'lucide-react';
import { getDoctorGlassStyle, getSubtle } from '../../appointment/UI/glassStyles';

export const DoctorHero: React.FC<{ doctor: any, greeting: string, currentDate: string, isDark: boolean }> = ({ doctor, greeting, currentDate }) => {
  return (
    <Box sx={{ mb: 4, flexShrink: 0 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -1, mb: 0.5 }}>
            {greeting}, {doctor.title} {doctor.lastName}
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {currentDate} • {doctor.specialization} Unit
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
};

export const DoctorSummaryCards: React.FC<{ stats: any, isDark: boolean }> = ({ stats, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);

  const cards = [
    { label: 'Waiting', value: stats.waitingPatients, icon: Users, color: '#f59e0b', category: 'Queue' },
    { label: 'Done', value: stats.queueDone, icon: Activity, color: '#8b5cf6', category: 'Queue' },
    { label: 'Total Today', value: stats.totalAppointments, icon: Calendar, color: '#3b82f6', category: 'Appointment' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle, color: '#10b981', category: 'Appointment' },
  ];

  return (
    <Stack direction="row" spacing={2} sx={{
      mb: 4,
      flexShrink: 0,
      overflowX: 'auto',
      pb: 1,
      msOverflowStyle: 'none',
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': { display: 'none' }
    }}>
      {cards.map((c, i) => (
        <Box key={i} sx={{
          ...glassStyle, p: 2.5, minWidth: 160, flex: 1,
          display: 'flex', flexDirection: 'column', gap: 1.5,
          position: 'relative', overflow: 'hidden'
        }}>
          <Box sx={{ position: 'absolute', top: -20, right: -20, opacity: 0.1, color: c.color }}>
            <c.icon size={80} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: `${c.color}15`, color: c.color, display: 'flex' }}>
              <c.icon size={18} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: c.color, fontWeight: 900, fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: 1.5, display: 'block', mb: -0.5, opacity: 0.8 }}>
                {c.category}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
                {c.label}
              </Typography>
            </Box>
          </Box>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{c.value}</Typography>
        </Box>
      ))}
    </Stack>
  );
};

export const NowServingPanel: React.FC<{ consultation: any, onEnd: () => void, onCallNext: () => void, isDark: boolean }> = ({ consultation, onEnd, onCallNext, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  if (!consultation.active) {
    return (
      <Box sx={{ ...glassStyle, p: 6, textAlign: 'center', border: `1px dashed ${subtle(0.2)}` }}>
        <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
          <Stethoscope size={32} />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Ready for the next patient</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>Call the next patient from the queue to start consulting.</Typography>
        <Button
          variant="contained"
          size="large"
          onClick={onCallNext}
          sx={{ borderRadius: 3, fontWeight: 800 }}
        >
          Call Next Patient
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{
      ...glassStyle, p: 0, overflow: 'hidden', position: 'relative',
      border: `1px solid ${isDark ? 'rgba(239,68,68,0.3)' : 'rgba(239,68,68,0.5)'}`,
      boxShadow: isDark ? '0 12px 40px rgba(239,68,68,0.15)' : 'none'
    }}>
      <Box sx={{
        position: 'absolute', top: -50, right: -50, width: 250, height: 250,
        background: 'radial-gradient(circle, rgba(239,68,68,0.15) 0%, transparent 70%)',
        filter: 'blur(30px)', pointerEvents: 'none'
      }} />
      <Box sx={{ p: 4, position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
          <Box>
            <Chip label="NOW SERVING" size="small" sx={{ bgcolor: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 900, letterSpacing: 1, mb: 2 }} />
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, letterSpacing: -0.5 }}>{consultation.patientName}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{consultation.age}Y • {consultation.gender} • Patient ID: {consultation.queueNumber}</Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block' }}>CONSULTATION TIME</Typography>
            <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
              <Clock size={24} color="#ef4444" /> {consultation.duration}
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ p: 3, bgcolor: subtle(0.03), borderRadius: 3, mb: 4, border: `1px solid ${subtle(0.05)}`, borderLeft: '4px solid #ef4444' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block', mb: 1 }}>REASON FOR VISIT</Typography>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>{consultation.reason}</Typography>
        </Box>

        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={onEnd} sx={{ flex: 1, py: 1.5, borderRadius: 3, fontWeight: 800, bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}>
            End Consultation
          </Button>
          <Button variant="outlined" sx={{ flex: 1, py: 1.5, borderRadius: 3, fontWeight: 800, borderColor: subtle(0.2), color: 'text.primary', '&:hover': { borderColor: subtle(0.4) } }}>
            Open Medical Record
          </Button>
        </Stack>
      </Box>
    </Box>
  );
};

export const TodaysAppointmentsPanel: React.FC<{ appointments: any[], isDark: boolean, onViewAll?: () => void }> = ({ appointments, isDark, onViewAll }) => {
  const glassStyle = getDoctorGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ ...glassStyle, p: 4 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Today's Appts</Typography>
        <Button size="small" onClick={onViewAll} endIcon={<ChevronRight size={16} />} sx={{ fontWeight: 700, textTransform: 'none' }}>View All</Button>
      </Stack>

      <Stack spacing={2} sx={{
        maxHeight: 400,
        overflowY: 'auto',
        pr: 0.5,
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' }
      }}>
        {appointments.map((apt) => (
          <Box key={apt.id} sx={{ p: 2, borderRadius: 3, bgcolor: subtle(0.02), border: `1px solid ${subtle(0.05)}`, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="caption" sx={{ fontWeight: 800, lineHeight: 1 }}>{apt.time.split(' ')[0]}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{apt.patientName}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{apt.reason}</Typography>
            </Box>
            <Chip size="small" label={apt.status} sx={{ bgcolor: apt.status === 'UPCOMING' ? subtle(0.08) : 'rgba(245,158,11,0.1)', color: apt.status === 'UPCOMING' ? 'text.secondary' : '#f59e0b', fontWeight: 700, borderRadius: 1.5 }} />
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

export const PendingQueuePanel: React.FC<{ queue: any[], onStart: (id: string) => void, isDark: boolean }> = ({ queue, onStart, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ ...glassStyle, p: 4, height: '100%' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Next in Queue</Typography>
      <Stack spacing={2} sx={{
        flex: 1,
        overflowY: 'auto',
        pr: 0.5,
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' }
      }}>
        {queue.length > 0 ? queue.map((p, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 3, border: `1px solid ${subtle(0.05)}`, cursor: 'pointer', '&:hover': { bgcolor: subtle(0.03) } }}>
            <Avatar sx={{ bgcolor: subtle(0.05), color: 'text.primary', fontWeight: 800, width: 36, height: 36 }}>{p.patientName[0]}</Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{p.patientName}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>Wait: {p.waitTime} • {p.queueNumber}</Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => onStart(p.id)}
              sx={{ bgcolor: 'rgba(16,185,129,0.1)', color: '#10b981' }}
            >
              <Play size={16} />
            </IconButton>
          </Box>
        )) : (
          <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic', textAlign: 'center', py: 2 }}>Queue is empty.</Typography>
        )}
      </Stack>
    </Box>
  );
};

export const ClinicalToolsMenu: React.FC<{ isDark: boolean, onNavigate: (path: string) => void }> = ({ isDark, onNavigate }) => {
  const glassStyle = getDoctorGlassStyle(isDark);

  const tools = [
    { label: 'Patient Records', icon: ClipboardList, color: '#3b82f6', path: '/doctor/records' },
    { label: 'Messages', icon: MessageSquare, color: '#10b981', path: '/doctor/messages' },
    { label: 'Schedule', icon: Calendar, color: '#f59e0b', path: '/doctor/appointments' },
    { label: 'Queue Ops', icon: Users, color: '#8b5cf6', path: '/doctor/queue' },
  ];

  return (
    <Grid container spacing={2}>
      {tools.map((t, i) => (
        <Grid size={{ xs: 6, sm: 3 }} key={i}>
          <Box
            onClick={() => onNavigate(t.path)}
            sx={{ ...glassStyle, p: 2, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', '&:hover': { transform: 'translateY(-2px)', bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' } }}
          >
            <Box sx={{ p: 1, borderRadius: 2, bgcolor: `${t.color}15`, color: t.color, display: 'flex' }}>
              <t.icon size={18} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 800 }}>{t.label}</Typography>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
};

export const DoctorRecentActivity: React.FC<{ activities: any[], isDark: boolean }> = ({ activities, isDark }) => {
  const glassStyle = getDoctorGlassStyle(isDark);

  return (
    <Box sx={{ ...glassStyle, p: 4, height: '100%' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Live Activity Stream</Typography>
      <Stack spacing={2.5} sx={{
        flex: 1,
        overflowY: 'auto',
        pr: 0.5,
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' }
      }}>
        {activities.map((act) => (
          <Stack key={act.id} direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Box sx={{ mt: 0.5, width: 8, height: 8, borderRadius: '50%', bgcolor: act.type === 'vitals' ? '#3b82f6' : act.type === 'completion' ? '#10b981' : '#8b5cf6' }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>{act.label}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{act.time}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
};
