import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GlobalLayout } from '../../layout/GlobalLayout';
import { Container, Box, Typography, Button, Paper, Stack, Grid } from '@mui/material';
import { Activity, Calendar, Users, Shield } from 'lucide-react';
import './LandingPage.css'; // Keep this for the floating abstract blobs animation

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <GlobalLayout>
      {/* Hero Section using MUI Container & Grid */}
      <Container maxWidth="lg" sx={{ pt: 8, pb: 12 }}>
        <Grid container component="div" spacing={8} sx={{ alignItems: 'center', minHeight: '80vh' }}>
          
          <Grid component="div" size={{ xs: 12, md: 6 }} sx={{ zIndex: 10 }}>
            <Box component="div" className="animate-fade-in">
              <Box 
                component="div"
                sx={{ 
                  display: 'inline-block', 
                  px: 2, 
                  py: 1, 
                  borderRadius: 5, 
                  bgcolor: 'rgba(59,130,246,0.1)', 
                  color: 'primary.main',
                  mb: 3,
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  border: '1px solid rgba(59,130,246,0.2)'
                }}>
                🔥 MUI Engineered Healthcare
              </Box>
              
              <Typography variant="h2" sx={{ mb: 3, letterSpacing: '-1px', fontSize: { xs: '3rem', md: '4.5rem' }, lineHeight: 1.1 }}>
                Intelligent Care,<br />
                <Box component="span" sx={{ 
                  background: 'linear-gradient(to right, #3b82f6, #8b5cf6)', 
                  backgroundClip: 'text', 
                  color: 'transparent',
                  WebkitBackgroundClip: 'text'
                }}>
                  Seamless Operations
                </Box>
              </Typography>
              
              <Typography variant="body1" sx={{ color: 'text.secondary', mb: 5, fontSize: '1.125rem', lineHeight: 1.6 }}>
                MediSync by GSY Pharma unifies queue management, medical records, and telemedicine into one breathtaking platform for patients, doctors, and staff.
              </Typography>
              
              <Stack direction="row" spacing={2} sx={{ justifyContent: { xs: 'center', md: 'flex-start' }}}>
                <Button 
                  variant="contained" 
                  size="large" 
                  onClick={() => navigate('/register')}
                  sx={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)', px: 4, py: 1.5 }}>
                  Get Started
                </Button>
                <Button 
                  variant="outlined" 
                  size="large" 
                  onClick={() => navigate('/login')}
                  sx={{ borderColor: 'rgba(255,255,255,0.2)', color: 'white', '&:hover': { borderColor: '#3b82f6', bgcolor: 'rgba(59,130,246,0.1)' }, px: 4, py: 1.5 }}>
                  Access Portal
                </Button>
              </Stack>
            </Box>
          </Grid>

          {/* Using custom CSS animations for the floating blobs since MUI sx is static styling */}
          <Grid component="div" size={{ xs: 12, md: 6 }} sx={{ position: 'relative', height: 500, display: { xs: 'none', md: 'flex' }, alignItems: 'center', justifyContent: 'center' }}>
            <Box component="div" className="hero-visual" sx={{ width: '100%', height: '100%' }}>
              <Box component="div" className="circle-glow-1" />
              <Box component="div" className="circle-glow-2" />
              
              {/* Floating MUI Papers serving as Glass Cards */}
              <Paper component="div" className="floating-card-1" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Activity color="#3b82f6" size={28} />
                <Box component="div">
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Vitals Updated</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>BP: 120/80</Typography>
                </Box>
              </Paper>
              
              <Paper component="div" className="floating-card-2" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Calendar color="#8b5cf6" size={28} />
                <Box component="div">
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Next Appointment</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>Tomorrow, 10:00 AM</Typography>
                </Box>
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Container>

      {/* Role-Based Highlights */}
      <Container id="features" maxWidth="lg" sx={{ py: 10 }}>
        <Box component="div" sx={{ textAlign: 'center', mb: 8 }}>
          <Typography variant="h3" sx={{ mb: 2 }}>A Unified Ecosystem</Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', fontSize: '1.125rem' }}>Tailored experiences for every role in the healthcare journey.</Typography>
        </Box>

        <Grid container component="div" spacing={4}>
          {/* Patient Card */}
          <Grid component="div" size={{ xs: 12, md: 4 }}>
            <Paper 
              component="div"
              sx={{ 
                p: 4, 
                height: '100%', 
                transition: 'all 0.3s ease', 
                '&:hover': { transform: 'translateY(-8px)', boxShadow: '0 12px 40px rgba(0,0,0,0.4), 0 0 20px rgba(59,130,246,0.2)', borderColor: 'rgba(59,130,246,0.4)' } 
              }}>
              <Box component="div" sx={{ width: 64, height: 64, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3, border: '1px solid rgba(59,130,246,0.3)', boxShadow: '0 0 20px rgba(59,130,246,0.4)' }}>
                <Users size={32} color="white" />
              </Box>
              <Typography variant="h5" sx={{ mb: 2 }}>For Patients</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>Empowering you with complete control over your healthcare journey.</Typography>
              
              <Stack spacing={2} sx={{ '& .bullet': { width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main', boxShadow: '0 0 8px #3b82f6' } }}>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Smart Queueing</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Easy Appointments</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Direct Messaging</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Medical Records</Box>
              </Stack>
            </Paper>
          </Grid>

          {/* Doctor Card */}
          <Grid component="div" size={{ xs: 12, md: 4 }}>
            <Paper 
              component="div"
              sx={{ 
                p: 4, 
                height: '100%', 
                transition: 'all 0.3s ease', 
                '&:hover': { transform: 'translateY(-8px)', boxShadow: '0 12px 40px rgba(0,0,0,0.4), 0 0 20px rgba(139,92,246,0.2)', borderColor: 'rgba(139,92,246,0.4)' } 
              }}>
              <Box component="div" sx={{ width: 64, height: 64, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3, border: '1px solid rgba(139,92,246,0.3)', boxShadow: '0 0 20px rgba(139,92,246,0.4)' }}>
                <Shield size={32} color="white" />
              </Box>
              <Typography variant="h5" sx={{ mb: 2 }}>For Doctors</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>Streamlining diagnosis and patient management in one secure interface.</Typography>
              
              <Stack spacing={2} sx={{ '& .bullet': { width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main', boxShadow: '0 0 8px #3b82f6' } }}>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Patient History</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Teleconsultations</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Digital Prescriptions</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Schedule Management</Box>
              </Stack>
            </Paper>
          </Grid>

          {/* Staff Card */}
          <Grid component="div" size={{ xs: 12, md: 4 }}>
            <Paper 
              component="div"
              sx={{ 
                p: 4, 
                height: '100%', 
                transition: 'all 0.3s ease', 
                '&:hover': { transform: 'translateY(-8px)', boxShadow: '0 12px 40px rgba(0,0,0,0.4), 0 0 20px rgba(20,184,166,0.2)', borderColor: 'rgba(20,184,166,0.4)' } 
              }}>
              <Box component="div" sx={{ width: 64, height: 64, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3, border: '1px solid rgba(20,184,166,0.3)', boxShadow: '0 0 20px rgba(20,184,166,0.4)' }}>
                <Activity size={32} color="white" />
              </Box>
              <Typography variant="h5" sx={{ mb: 2 }}>For Clinic Staff</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>Tools to accelerate operations and keep the clinic running smoothly.</Typography>
              
              <Stack spacing={2} sx={{ '& .bullet': { width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main', boxShadow: '0 0 8px #3b82f6' } }}>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Ultra-fast Vitals</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Real-time Queue</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Patient Registration</Box>
                <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}><Box component="div" className="bullet"/> Walk-in Accommodations</Box>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </GlobalLayout>
  );
};
