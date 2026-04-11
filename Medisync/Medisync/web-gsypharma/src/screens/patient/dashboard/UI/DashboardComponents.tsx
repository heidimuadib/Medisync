import React from 'react';
import { Box, Typography, Stack, Button, Avatar, Chip, IconButton, useTheme } from '@mui/material';
import { Clock, Calendar, Mail, FileText, ChevronRight, Activity, Bell, User } from 'lucide-react';
import { getGlassStyle, getSubtle } from '../../appointment/UI/glassStyles';

export const WelcomeHero: React.FC<{ user: any, greeting: string, currentDate: string, isDark: boolean }> = ({ user, greeting, currentDate, isDark }) => {
  const glassDetails = getGlassStyle(isDark);
  return (
    <Box sx={{ mb: 4 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -1, mb: 0.5 }}>
            {greeting}, {user.firstName}
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {currentDate}
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <IconButton sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderRadius: 3 }}>
            <Bell size={20} />
          </IconButton>
          <Avatar sx={{ bgcolor: 'primary.main', width: 44, height: 44, fontWeight: 800 }}>
            {user.firstName[0]}
          </Avatar>
        </Stack>
      </Stack>
    </Box>
  );
};

export const SummaryCards: React.FC<{ stats: any, isDark: boolean }> = ({ stats, isDark }) => {
  const subtle = (o: number) => getSubtle(isDark, o);
  const glassStyle = getGlassStyle(isDark);

  const cards = [
    { label: 'Active Queue', value: stats.activeQueue ? '1 Ticket' : 'None', icon: Clock, color: '#f59e0b' },
    { label: 'Appointments', value: stats.hasUpcomingAppointment ? '1 Upcoming' : 'None', icon: Calendar, color: '#3b82f6' },
    { label: 'Unread Messages', value: stats.unreadMessages > 0 ? `${stats.unreadMessages} New` : 'All caught up', icon: Mail, color: '#10b981' },
  ];

  return (
    <Stack direction="row" spacing={2} sx={{ mb: 4, overflowX: 'auto', pb: 1, '&::-webkit-scrollbar': { height: 4 } }}>
      {cards.map((c, i) => (
        <Box key={i} sx={{ 
          ...glassStyle, p: 2.5, minWidth: 200, flex: 1, 
          display: 'flex', alignItems: 'center', gap: 2,
          '&:hover': { transform: 'translateY(-2px)', boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.5)' : '0 12px 40px rgba(0,0,0,0.1)' }
        }}>
          <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: `${c.color}15`, color: c.color, display: 'flex' }}>
            <c.icon size={24} />
          </Box>
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, display: 'block', mb: 0.5 }}>
              {c.label}
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 900 }}>{c.value}</Typography>
          </Box>
        </Box>
      ))}
    </Stack>
  );
};

export const QueueStatusPanel: React.FC<{ queue: any, isDark: boolean }> = ({ queue, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  if (!queue.active) {
    return (
      <Box sx={{ ...glassStyle, p: 4, textAlign: 'center' }}>
        <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>No active queue ticket.</Typography>
        <Button variant="contained" sx={{ mt: 2, borderRadius: 3, fontWeight: 700 }}>Join Queue</Button>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      ...glassStyle, p: 0, overflow: 'hidden', position: 'relative',
      border: `2px solid ${isDark ? 'rgba(59,130,246,0.3)' : 'rgba(59,130,246,0.5)'}`
    }}>
      <Box sx={{ 
        position: 'absolute', top: -100, right: -100, width: 300, height: 300, 
        background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)',
        filter: 'blur(40px)', pointerEvents: 'none' 
      }} />
      <Box sx={{ p: 4, position: 'relative', zIndex: 1 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Chip label="LIVE STATUS" size="small" sx={{ bgcolor: 'rgba(59,130,246,0.1)', color: '#3b82f6', fontWeight: 900, letterSpacing: 1, mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5 }}>{queue.doctorName}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>{queue.specialization}</Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: 1, display: 'block' }}>YOUR TICKET</Typography>
            <Typography variant="h2" sx={{ fontWeight: 900, color: 'primary.main', fontFamily: '"Outfit", sans-serif', lineHeight: 1 }}>
              {queue.queueNumber}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={4} sx={{ p: 2.5, bgcolor: subtle(0.03), borderRadius: 4, border: `1px solid ${subtle(0.05)}` }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.5 }}>Est. Wait Time</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>~{queue.estimatedWait} mins</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.5 }}>Patients Ahead</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{queue.patientsAhead}</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 0.5 }}>Now Serving</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900, color: '#f59e0b' }}>{queue.nowServing}</Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};

export const UpcomingAppointmentCard: React.FC<{ appointment: any, isDark: boolean }> = ({ appointment, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  if (!appointment) return null;

  return (
    <Box sx={{ ...glassStyle, p: 4 }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Next Appointment</Typography>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ width: 60, height: 60, borderRadius: 4, bgcolor: 'rgba(16,185,129,0.1)', color: '#10b981', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Calendar size={24} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2, mb: 0.5 }}>{appointment.doctorName}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>{appointment.specialization}</Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Chip size="small" label={appointment.date} sx={{ bgcolor: subtle(0.05), fontWeight: 700 }} />
            <Chip size="small" label={appointment.time} sx={{ bgcolor: subtle(0.05), fontWeight: 700 }} />
          </Stack>
        </Box>
        <IconButton sx={{ bgcolor: subtle(0.04) }}><ChevronRight size={20} /></IconButton>
      </Stack>
    </Box>
  );
};

export const RecentActivityList: React.FC<{ activities: any[], isDark: boolean }> = ({ activities, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ ...glassStyle, p: 4, height: '100%' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Recent Activity</Typography>
      <Stack spacing={2.5}>
        {activities.map((act) => (
          <Stack key={act.id} direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: act.type === 'queue' ? '#f59e0b' : act.type === 'appointment' ? '#3b82f6' : '#10b981' }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{act.label}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{act.date}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
};

export const MessagesPreviewCards: React.FC<{ messages: any[], isDark: boolean }> = ({ messages, isDark }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);

  return (
    <Box sx={{ ...glassStyle, p: 4, height: '100%' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>Messages</Typography>
      <Stack spacing={2}>
        {messages.map((msg) => (
          <Box key={msg.id} sx={{ p: 2, borderRadius: 3, bgcolor: msg.unread ? 'rgba(59,130,246,0.05)' : subtle(0.02), border: `1px solid ${msg.unread ? 'rgba(59,130,246,0.2)' : subtle(0.05)}`, cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: subtle(0.05) } }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: msg.unread ? 800 : 700, color: msg.unread ? 'primary.main' : 'text.primary' }}>{msg.sender}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{msg.time}</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{msg.preview}</Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

export const QuickActionsMenu: React.FC<{ isDark: boolean, actions: any }> = ({ isDark, actions }) => {
  const glassStyle = getGlassStyle(isDark);
  const subtle = (o: number) => getSubtle(isDark, o);
  
  const buttons = [
    { label: 'Join Queue', icon: Clock, onClick: actions.handleJoinQueue, color: '#f59e0b' },
    { label: 'Book Visit', icon: Calendar, onClick: actions.handleBookAppointment, color: '#3b82f6' },
    { label: 'Messages', icon: Mail, onClick: actions.handleViewMessages, color: '#10b981' },
    { label: 'My Records', icon: FileText, onClick: actions.handleViewProfile, color: '#8b5cf6' },
  ];

  return (
    <Stack direction="row" spacing={2} sx={{ mb: 4, flexWrap: 'wrap', gap: 2 }}>
      {buttons.map((b, i) => (
        <Button key={i} onClick={b.onClick} sx={{ ...glassStyle, flex: 1, minWidth: 150, p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'center', color: 'text.primary', textTransform: 'none', '&:hover': { transform: 'translateY(-2px)' } }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: `${b.color}15`, color: b.color }}>
            <b.icon size={20} />
          </Box>
          <Typography variant="body2" sx={{ fontWeight: 800 }}>{b.label}</Typography>
        </Button>
      ))}
    </Stack>
  );
};
