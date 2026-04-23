import React from 'react';
import { Box, Typography, Stack, Button, Avatar, IconButton, Popover, List, ListItem, ListItemAvatar, ListItemText, Divider, Badge, Grid } from '@mui/material';
import { Clock, Calendar, Bell, User, Ticket, Mail } from 'lucide-react';
import { getGlassStyle, getSubtle } from '../../appointment/UI/glassStyles';
import { useNavigate } from 'react-router-dom';

export const WelcomeHero: React.FC<{
  user: any,
  greeting: string,
  currentDate: string,
  isDark: boolean,
  onNotificationsClick: () => void,
  notifications?: any[]
}> = ({ user, greeting, currentDate, isDark, onNotificationsClick, notifications = [] }) => {
  const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);
  const navigate = useNavigate();
  const subtle = (o: number) => getSubtle(isDark, o);
  const glassStyle = getGlassStyle(isDark);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    onNotificationsClick();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  
  // Use first name and last name for better initials
  const initials = user?.firstName && user?.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`
    : user?.firstName 
      ? user.firstName[0] 
      : (user?.first_name ? user.first_name[0] : 'U');

  return (
    <Box sx={{ mb: 4 }}>
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -1, mb: 0.5 }}>
            {greeting}, {user?.firstName || user?.first_name}
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {currentDate}
          </Typography>
        </Box>
        <Stack sx={{ flexDirection: 'row', gap: 2 }}>
          <IconButton
            onClick={handleClick}
            sx={{
              bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
              borderRadius: 3,
              position: 'relative',
              transition: 'all 0.2s',
              '&:hover': { transform: 'scale(1.05)', bgcolor: subtle(0.08) }
            }}
          >
            <Badge color="error" variant="dot" invisible={!notifications.some(n => n.unread)}>
              <Bell size={20} />
            </Badge>
          </IconButton>

          <Popover
            open={open}
            anchorEl={anchorEl}
            onClose={handleClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
              paper: {
                sx: {
                  ...glassStyle,
                  mt: 1.5,
                  width: 320,
                  maxHeight: 450,
                  borderRadius: 4,
                  boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.4)' : '0 20px 40px rgba(0,0,0,0.1)',
                  border: `1px solid ${subtle(0.25)}`,
                  backgroundImage: 'none',
                  overflow: 'hidden'
                }
              }
            }}
          >
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: subtle(0.02) }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Notifications</Typography>
              <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 800, cursor: 'pointer' }}>Mark all read</Typography>
            </Box>
            <Divider />
            <List sx={{ p: 0 }}>
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <ListItem key={notif.id} sx={{
                    p: 2,
                    cursor: 'pointer',
                    bgcolor: notif.unread ? subtle(0.03) : 'transparent',
                    '&:hover': { bgcolor: subtle(0.05) }
                  }}>
                    <ListItemAvatar sx={{ minWidth: 48 }}>
                      <Avatar sx={{
                        width: 36, height: 36,
                        bgcolor: notif.unread ? 'primary.main' : subtle(0.1),
                        color: notif.unread ? '#fff' : 'text.secondary'
                      }}>
                        {notif.type === 'queue' ? <Clock size={18} /> :
                          notif.type === 'appointment' ? <Calendar size={18} /> :
                            <Mail size={18} />}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      disableTypography
                      primary={
                        <Typography sx={{ fontWeight: 800, fontSize: '0.85rem' }}>
                          {notif.sender || notif.label}
                        </Typography>
                      }
                      secondary={
                        <Typography sx={{ fontWeight: 600, fontSize: '0.75rem', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: 'text.secondary' }}>
                          {notif.preview || notif.date}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))
              ) : (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>No new notifications</Typography>
                </Box>
              )}
            </List>
            <Divider />
            <Box sx={{ p: 1.5, textAlign: 'center', bgcolor: subtle(0.01) }}>
              <Button size="small" fullWidth sx={{ fontWeight: 800, textTransform: 'none' }}>View All Activity</Button>
            </Box>
          </Popover>

          <Avatar
            src={user?.profilePictureUrl || user?.profile_picture_url}
            onClick={() => navigate('/patient/profile')}
            sx={{ 
              bgcolor: 'primary.main', 
              width: 44, 
              height: 44, 
              fontWeight: 800, 
              cursor: 'pointer',
              transition: 'transform 0.2s',
              '&:hover': { transform: 'scale(1.1)', boxShadow: '0 0 15px rgba(59,130,246,0.5)' }
            }}
          >
            {initials}
          </Avatar>
        </Stack>
      </Stack>
    </Box>
  );
};

export const QueueStatusPanel: React.FC<{ queue: any, isDark: boolean, actions: any }> = ({ queue, isDark, actions }) => {
  const glassStyle = getGlassStyle(isDark);
  const isInQueue = !!queue?.active;

  return (
    <Box sx={{
      ...glassStyle, p: 0, overflow: 'hidden',
      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#ffffff',
      borderRadius: '24px',
      boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(100,116,139,0.08)',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'}`,
      mb: 3
    }}>
      <Box sx={{ p: 3 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', mb: 2.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: '14px', bgcolor: isDark ? 'rgba(16,185,129,0.1)' : '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2 }}>
            <Ticket size={22} color="#10b981" />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 15, fontWeight: 800, color: isDark ? '#f8fafc' : '#0f172a' }}>Queue Status</Typography>
            <Typography sx={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
              {isInQueue ? (queue.specialization || 'General Medicine') : 'Not in queue'}
            </Typography>
          </Box>
          {isInQueue && (
            <Box sx={{ px: 1.5, py: 0.5, borderRadius: '8px', bgcolor: '#dcfce7', color: '#15803d', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              LIVE
            </Box>
          )}
        </Stack>

        {isInQueue ? (
          <Box sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderRadius: '16px', py: 2, mb: 3 }}>
            <Grid container spacing={1} sx={{ px: 1 }}>
              <Grid size={4} sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 800, mb: 0.5, textTransform: 'uppercase' }}>Position</Typography>
                <Typography sx={{ fontSize: 28, fontWeight: 900, color: '#10b981', lineHeight: 1 }}>#{queue.queueNumber}</Typography>
              </Grid>
              <Grid size={4} sx={{ textAlign: 'center', borderLeft: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, borderRight: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}` }}>
                <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 800, mb: 0.5, textTransform: 'uppercase' }}>Est. Wait</Typography>
                <Typography sx={{ fontSize: 20, fontWeight: 900, color: isDark ? '#f8fafc' : '#0f172a', lineHeight: 1.4 }}>{queue.estimatedWait || 0}m</Typography>
              </Grid>
              <Grid size={4} sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 800, mb: 0.5, textTransform: 'uppercase' }}>Ahead</Typography>
                <Typography sx={{ fontSize: 20, fontWeight: 900, color: isDark ? '#f8fafc' : '#0f172a', lineHeight: 1.4 }}>{queue.peopleAhead || 0}</Typography>
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box sx={{ mb: 3, py: 2, textAlign: 'center' }}>
            <Typography sx={{ color: '#64748b', fontSize: 14, fontWeight: 500 }}>Join a queue to see your live status here.</Typography>
          </Box>
        )}

        <Button
          fullWidth
          variant="contained"
          onClick={actions.handleJoinQueue}
          sx={{
            bgcolor: '#10b981',
            py: 2,
            borderRadius: '16px',
            textTransform: 'none',
            fontWeight: 700,
            fontSize: 16,
            '&:hover': { bgcolor: '#059669' },
            boxShadow: '0 6px 12px rgba(16,185,129,0.3)'
          }}
        >
          {isInQueue ? 'View Ticket' : 'Join Queue'}
        </Button>
      </Box>
    </Box>
  );
};

export const UpcomingAppointmentCard: React.FC<{ appointment: any, isDark: boolean, actions: any }> = ({ appointment, isDark, actions }) => {
  const glassStyle = getGlassStyle(isDark);
  const hasNextAppointment = !!appointment;

  return (
    <Box sx={{
      ...glassStyle, p: 0, overflow: 'hidden',
      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#ffffff',
      borderRadius: '24px',
      boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(100,116,139,0.08)',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'}`,
      mb: 3
    }}>
      <Box sx={{ p: 3 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', mb: 2.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: '14px', bgcolor: isDark ? 'rgba(59,130,246,0.1)' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2 }}>
            <Calendar size={22} color="#3b82f6" />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 15, fontWeight: 800, color: isDark ? '#f8fafc' : '#0f172a' }}>Next Appointment</Typography>
            <Typography sx={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
              {hasNextAppointment ? `${appointment.date} @ ${appointment.time}` : 'No upcoming appointments'}
            </Typography>
          </Box>
          {hasNextAppointment && (
            <Box sx={{
              px: 1.5, py: 0.5, borderRadius: '8px',
              bgcolor: appointment.status === 'APPROVED' ? '#dcfce7' : '#fef3c7',
              color: appointment.status === 'APPROVED' ? '#15803d' : '#92400e',
              fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5
            }}>
              {appointment.status}
            </Box>
          )}
        </Stack>

        {hasNextAppointment ? (
          <Box sx={{ mb: 3 }}>
            <Stack sx={{ flexDirection: 'row', alignItems: 'center', p: 1.5, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderRadius: '16px' }}>
              <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2 }}>
                <User size={28} color="#ffffff" />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 16, fontWeight: 700, color: isDark ? '#f8fafc' : '#1e293b' }}>
                  {appointment.doctorName?.startsWith('Dr.') ? appointment.doctorName : `Dr. ${appointment.doctorName}`}
                </Typography>
                <Typography sx={{ fontSize: 13, color: '#64748b' }}>{appointment.specialization || 'General Practitioner'}</Typography>
              </Box>
            </Stack>
          </Box>
        ) : (
          <Box sx={{ mb: 3, py: 2 }}>
            <Typography sx={{ color: '#64748b', fontSize: 14 }}>You have no scheduled appointments.</Typography>
          </Box>
        )}

        <Button
          fullWidth
          variant="contained"
          onClick={hasNextAppointment ? actions.handleViewAppointment : actions.handleBookAppointment}
          sx={{
            bgcolor: '#3b82f6',
            py: 2,
            borderRadius: '16px',
            textTransform: 'none',
            fontWeight: 700,
            fontSize: 16,
            '&:hover': { bgcolor: '#2563eb' },
            boxShadow: '0 6px 12px rgba(59,130,246,0.3)'
          }}
        >
          {hasNextAppointment ? 'View Details' : 'Book Appointment'}
        </Button>
      </Box>
    </Box>
  );
};
