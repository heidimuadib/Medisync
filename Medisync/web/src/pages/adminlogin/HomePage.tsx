import { Typography, Container, Box, Button, Grid, Paper, AppBar, Toolbar } from '@mui/material';
import { Link } from 'react-router-dom';
import EventIcon from '@mui/icons-material/Event';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';

const HomePage = () => {
  return (
    <Box sx={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      {/* --- Header --- */}
      <AppBar position="static" color="transparent" elevation={0} sx={{ py: 1 }}>
        <Container maxWidth="lg">
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold', color: 'primary.main' }}>
              MediSync
            </Typography>
            <Button 
              variant="outlined" 
              color="primary" 
              component={Link} 
              to="/login"
            >
              Admin Login
            </Button>
          </Toolbar>
        </Container>
      </AppBar>

      {/* --- Hero Section --- */}
      <Container maxWidth="lg" sx={{ mt: { xs: 4, md: 10 } }}>
        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography 
              variant="h2" 
              component="h1" 
              gutterBottom 
              sx={{ fontWeight: 700, color: '#2c3e50' }}
            >
              Your Integrated Healthcare Management System
            </Typography>
            <Typography variant="h6" component="p" sx={{ color: '#34495e', mb: 4 }}>
              Streamline appointments, manage patient records, and enhance communication, all from one secure, centralized platform.
            </Typography>
            <Button 
              variant="contained" 
              color="primary" 
              component={Link} 
              to="/login" // Or a "/register" or "/demo" page
              size="large"
              sx={{
                px: 5,
                py: 1.5,
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: 25,
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              }}
            >
              Get Started
            </Button>
          </Grid>
          <Grid item xs={12} md={6}>
            {/* This is a placeholder for a visual element.
              Replace the Box with an <img /> tag pointing to a relevant illustration or screenshot.
              You can find free illustrations on sites like undraw.co or freepik.com.
              Search for "doctor", "health", "technology".
            */}
            <Box
              sx={{
                height: { xs: 250, sm: 350, md: 400 },
                backgroundColor: '#e0e0e0', // Placeholder color
                borderRadius: 3,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#757575',
                fontSize: '1.2rem'
              }}
            >
              [App Screenshot or Illustration Here]
            </Box>
          </Grid>
        </Grid>
      </Container>

      {/* --- Features Section --- */}
      <Box sx={{ py: { xs: 6, md: 12 }, backgroundColor: '#ffffff' }}>
        <Container maxWidth="lg">
          <Typography variant="h4" component="h2" align="center" gutterBottom sx={{ fontWeight: 'bold', color: '#2c3e50', mb: 6 }}>
            Everything You Need in One Place
          </Typography>
          <Grid container spacing={5}>
            {[
              {
                icon: <EventIcon fontSize="large" color="primary" />,
                title: 'Effortless Scheduling',
                description: 'Manage doctor schedules and patient appointments with an intuitive calendar system.'
              },
              {
                icon: <FolderSharedIcon fontSize="large" color="primary" />,
                title: 'Centralized Patient Records',
                description: 'Access and update patient information securely from anywhere, at any time.'
              },
              {
                icon: <QuestionAnswerIcon fontSize="large" color="primary" />,
                title: 'Secure Communication',
                description: 'Enable direct and secure messaging between patients and healthcare providers.'
              }
            ].map((feature, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Paper elevation={0} sx={{ p: 4, textAlign: 'center', backgroundColor: '#f8f9fa', borderRadius: 2 }}>
                  <Box mb={2}>{feature.icon}</Box>
                  <Typography variant="h6" component="h3" gutterBottom sx={{ fontWeight: 'bold' }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body1" color="textSecondary">
                    {feature.description}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
      
      {/* --- Footer --- */}
      <Box component="footer" sx={{ py: 4, backgroundColor: '#2c3e50', color: '#ffffff' }}>
        <Container maxWidth="lg">
          <Typography variant="body2" align="center">
            &copy; {new Date().getFullYear()} MediSync. All Rights Reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default HomePage;