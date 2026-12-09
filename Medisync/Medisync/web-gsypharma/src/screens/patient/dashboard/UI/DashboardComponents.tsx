import React from 'react';
import { Box, Typography, Stack, Button, Avatar, IconButton, Popover, List, ListItem, ListItemAvatar, ListItemText, Divider, Badge } from '@mui/material';
import { Clock, Calendar, Bell, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Patient dashboard components (spec §4.5): one plain greeting line, a
 * plain next-appointment list row. No hero, no coloured icon tiles, no
 * status pills, no glass. The queue panel is the shared QueueTicket,
 * rendered by the director — not a second ticket here.
 */

export const GreetingBar: React.FC<{
  user: any,
  greeting: string,
  currentDate: string,
  onNotificationsClick: () => void,
  notifications?: any[]
}> = ({ user, greeting, currentDate, onNotificationsClick, notifications = [] }) => {
  const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);
  const navigate = useNavigate();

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

  const firstName = user?.firstName || user?.first_name || 'Patient';

  return (
    <Box sx={{ mb: 3 }}>
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="body1" component="p" sx={{ fontWeight: 700, fontSize: '1.125rem', color: '#0f172a' }}>
            {greeting}, {firstName}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {currentDate}
          </Typography>
        </Box>
        <Stack sx={{ flexDirection: 'row', gap: 1.5, alignItems: 'center' }}>
          <IconButton
            onClick={handleClick}
            aria-label="Notifications"
            sx={{
              bgcolor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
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
                  mt: 1.5,
                  width: 320,
                  maxHeight: 450,
                  borderRadius: '6px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  boxShadow: 'none',
                  overflow: 'hidden'
                }
              }
            }}
          >
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Notifications</Typography>
              <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700 }}>Mark all read</Typography>
            </Box>
            <Divider />
            <List sx={{ p: 0 }}>
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <ListItem key={notif.id} sx={{ p: 2 }}>
                    <ListItemAvatar sx={{ minWidth: 48 }}>
                      <Avatar sx={{
                        width: 36, height: 36,
                        bgcolor: notif.unread ? 'primary.main' : '#f8fafc',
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
                        <Typography sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                          {notif.sender || notif.label}
                        </Typography>
                      }
                      secondary={
                        <Typography sx={{ fontWeight: 400, fontSize: '0.75rem', color: 'text.secondary' }}>
                          {notif.preview || notif.date}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))
              ) : (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>No new notifications</Typography>
                </Box>
              )}
            </List>
          </Popover>

          <Avatar
            src={user?.profilePictureUrl || user?.profile_picture_url}
            onClick={() => navigate('/patient/profile')}
            sx={{
              bgcolor: 'primary.main',
              width: 44,
              height: 44,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {initials}
          </Avatar>
        </Stack>
      </Stack>
    </Box>
  );
};

export const NextAppointmentRow: React.FC<{ appointment: any, actions: any }> = ({ appointment, actions }) => {
  const hasNextAppointment = !!appointment;

  return (
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 2 }}>
      {hasNextAppointment ? (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          <Box component="li" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>
                {appointment.doctorName?.startsWith('Dr.') ? appointment.doctorName : `Dr. ${appointment.doctorName}`}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {appointment.specialization || 'General Practitioner'} — {appointment.date}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              onClick={actions.handleViewAppointment}
              sx={{ fontWeight: 700, textTransform: 'none', borderRadius: '6px' }}
            >
              View details
            </Button>
          </Box>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>You have no scheduled appointments.</Typography>
          <Button
            variant="contained"
            onClick={actions.handleBookAppointment}
            sx={{ fontWeight: 700, textTransform: 'none', borderRadius: '6px' }}
          >
            Book appointment
          </Button>
        </Box>
      )}
    </Box>
  );
};
