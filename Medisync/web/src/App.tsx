import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/adminlogin/HomePage';
import LoginPage from './pages/adminlogin/LoginPage';
import AdminDashboard from './pages/admindashboard/dashboard/AdminDashboard';
import ProtectedRoute from './routing/ProtectedRoute';



function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* No register route on web */}
        {/* Admin-Only Routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />

      
      </Routes>
    </Router>
  );
}

export default App;
