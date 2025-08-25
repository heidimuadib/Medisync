import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Avatar,
  Alert,
  Paper,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Queue as QueueIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user || user.role !== 'DOCTOR') {
    return (
      <Container>
        <Alert severity="error">Access denied. Only doctors can view this page.</Alert>
      </Container>
    );
  }

  const dashboardItems = [
    {
      title: 'Patient Conversations',
      description: 'Chat with your patients in real-time',
      icon: <ChatIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      action: () => navigate('/doctor/chat'),
      color: 'primary.main',
    },
    {
      title: 'Patient Queue',
      description: 'Manage your patient queue and consultations',
      icon: <QueueIcon sx={{ fontSize: 40, color: 'secondary.main' }} />,
      action: () => navigate('/doctor/queue'),
      color: 'secondary.main',
    },
    {
      title: 'Schedule',
      description: 'View and manage your appointments',
      icon: <ScheduleIcon sx={{ fontSize: 40, color: 'success.main' }} />,
      action: () => navigate('/doctor/appointments'),
      color: 'success.main',
    },
    {
      title: 'Profile',
      description: 'Update your profile and preferences',
      icon: <PersonIcon sx={{ fontSize: 40, color: 'info.main' }} />,
      action: () => navigate('/doctor/profile'),
      color: 'info.main',
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {/* Welcome Header */}
      <Paper elevation={2} sx={{ p: 3, mb: 4, bgcolor: 'primary.main', color: 'white' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ mr: 2, bgcolor: 'white', color: 'primary.main', width: 64, height: 64 }}>
            {user.first_name ? user.first_name.charAt(0).toUpperCase() : 'D'}
          </Avatar>
          <Box>
            <Typography variant="h4" gutterBottom>
              Welcome back, Dr. {user.first_name} {user.last_name}!
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9 }}>
              {user.specialization || 'General Medicine'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Dashboard Grid */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Quick Actions
      </Typography>
      
      <Grid container spacing={3}>
        {dashboardItems.map((item, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card 
              sx={{ 
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                <Box sx={{ mb: 2 }}>
                  {item.icon}
                </Box>
                <Typography variant="h6" gutterBottom>
                  {item.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.description}
                </Typography>
              </CardContent>
              <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                <Button 
                  variant="contained" 
                  onClick={item.action}
                  sx={{ 
                    bgcolor: item.color,
                    '&:hover': {
                      bgcolor: item.color,
                      opacity: 0.9,
                    }
                  }}
                >
                  Open
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quick Stats */}
      <Box sx={{ mt: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
          Today's Overview
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={2} sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" color="primary.main" gutterBottom>
                0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Patients in Queue
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={2} sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" color="secondary.main" gutterBottom>
                0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unread Messages
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={2} sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" color="success.main" gutterBottom>
                0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Consultations Today
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={2} sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" color="info.main" gutterBottom>
                0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Patients
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default DoctorDashboard;
