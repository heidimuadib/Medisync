import { Typography, Container, Grid, Paper } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';

interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  appointmentsToday: number;
}

const fetchDashboardStats = async () => {
  const { data } = await api.get('/dashboard/stats');
  return data;
};

const AdminDashboard = () => {
  const { data: stats, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['dashboardStats'],
    queryFn: fetchDashboardStats,
  });

  if (isLoading) return <p>Loading dashboard...</p>;
  if (error) return <p>Error fetching dashboard data</p>;

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Admin Dashboard
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4} lg={3}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 240 }}>
            <Typography component="h2" variant="h6" color="primary" gutterBottom>
              Total Patients
            </Typography>
            <Typography component="p" variant="h4">
              {stats?.totalPatients}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4} lg={3}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 240 }}>
            <Typography component="h2" variant="h6" color="primary" gutterBottom>
              Total Doctors
            </Typography>
            <Typography component="p" variant="h4">
              {stats?.totalDoctors}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4} lg={3}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 240 }}>
            <Typography component="h2" variant="h6" color="primary" gutterBottom>
              Appointments Today
            </Typography>
            <Typography component="p" variant="h4">
              {stats?.appointmentsToday}
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default AdminDashboard;
