import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/adminlogin/HomePage';
import LoginPage from './pages/adminlogin/LoginPage';
import AdminDashboard from './pages/admindashboard/dashboard/AdminDashboard';
import AdminUserPage from './pages/adminuser/user/AdminUser';
import ProtectedRoute from './routing/ProtectedRoute';
import AdminMedicalRecords from './pages/adminmedicalrecords/medicalrecords/AdminMedicalRecords';
import AdminAppointments from './pages/adminappointments/appointments/AdminAppointments';
import AdminPayment from './pages/adminpayment/payment/AdminPayment';
import Sidebar from './sidebar/Sidebar';
import { useAuth } from './context/AuthContext';
import { Box } from '@mui/material';

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        {/* Sidebar - only show for authenticated users */}
        {user && <Sidebar />}
        
        {/* Main content area */}
        <Box sx={{ flex: 1, ml: user ? '280px' : 0, transition: 'margin-left 0.3s ease' }}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            
            {/* Admin-Only Routes */}
            <Route path="/admin/dashboard" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminUserPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/appointments" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminAppointments />
              </ProtectedRoute>
            } />
            <Route path="/admin/medical-records" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminMedicalRecords />
              </ProtectedRoute>
            } />
            <Route path="/admin/payments" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminPayment />
              </ProtectedRoute>
            } />
          </Routes>
        </Box>
      </Box>
    </Router>
  );
}

export default App;
