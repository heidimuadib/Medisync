import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
// import HomePage from './pages/adminlogin/HomePage'; // TODO: restore if used
import LoginPage from './pages/adminlogin/LoginPage';
import AdminDashboard from './pages/admindashboard/dashboard/AdminDashboard';
import AdminUserPage from './pages/adminuser/user/AdminUser';
import ProtectedRoute from './routing/ProtectedRoute';
import AdminMedicalRecords from './pages/adminmedicalrecords/medicalrecords/AdminMedicalRecords';
import AdminAppointments from './pages/adminappointments/appointments/AdminAppointments';
import AdminVitals from './pages/adminvitals/AdminVitals';
import AdminReports from './pages/adminreports/AdminReports';
import AdminScheduleManagement from './pages/adminschedule/schedule/AdminScheduleManagement';
import Sidebar from './sidebar/Sidebar';
import { useAuth } from './context/AuthContext';
import { Box } from '@mui/material';
// Inventory screens
import InventoryDashboard from '../INVENTORY/Dashboard/director/InventoryDashboard';
import ProductList from '../INVENTORY/Products/director/ProductList';
import ReceiveStock from '../INVENTORY/StockManagement/director/ReceiveStock';
import SupplierList from '../INVENTORY/Suppliers/director/SupplierList';
import Reports from '../INVENTORY/Reports/director/Reports';
import StockItems from '../INVENTORY/StockItems/director/StockItems';
// POS screens
import POS from '../POS/pos/UI/POS';
// POS Admin screens
import POSDashboard from './pages/posadmin/dashboard/director/POSDashboard';
import POSSales from './pages/posadmin/sales/POSSales';
import POSReports from './pages/posadmin/reports/POSReports';
import AdminQueueing from './pages/adminqueueing/AdminQueueing';

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();
  // Hide sidebar only for the actual POS checkout screen
  const isPOS = location.pathname === '/pos' || location.pathname.startsWith('/pos/checkout');
  const isLoginPage = location.pathname === '/login';
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar - only show for authenticated users and not POS or Login */}
      {user && !isPOS && !isLoginPage && <Sidebar />}
      {/* Main content area */}
      <Box
        sx={{
          flex: 1,
          ml: user && !isPOS && !isLoginPage ? 'var(--sidebar-width, 280px)' : 0,
          transition: 'margin-left 0.2s ease',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          height: '100vh',
        }}
      >
        <Routes>
          {/* Landing route: always send to login to avoid auto-jumping to any panel */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          {/* Admin-Only Routes */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminUserPage />
            </ProtectedRoute>
          } />
          <Route path="/admin/schedule-management" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminScheduleManagement />
            </ProtectedRoute>
          } />
          <Route path="/admin/appointments" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminAppointments />
            </ProtectedRoute>
          } />
          <Route path="/admin/queueing" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminQueueing />
            </ProtectedRoute>
          } />
          <Route path="/admin/medical-records" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminMedicalRecords />
            </ProtectedRoute>
          } />
          <Route path="/admin/vitals" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminVitals />
            </ProtectedRoute>
          } />
          <Route path="/admin/reports" element={
            <ProtectedRoute roles={['ADMIN', 'SUPERADMIN']}>
              <AdminReports />
            </ProtectedRoute>
          } />
          {/* Inventory Routes */}
          <Route path="/inventory/dashboard" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <InventoryDashboard />
            </ProtectedRoute>
          } />
          <Route path="/inventory/products" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <ProductList />
            </ProtectedRoute>
          } />
          <Route path="/inventory/receive" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <ReceiveStock />
            </ProtectedRoute>
          } />
          <Route path="/inventory/stock-items" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <StockItems />
            </ProtectedRoute>
          } />
          <Route path="/inventory/suppliers" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <SupplierList />
            </ProtectedRoute>
          } />
          <Route path="/inventory/reports" element={
            <ProtectedRoute roles={['INVENTORY_ADMIN', 'SUPERADMIN']}>
              <Reports />
            </ProtectedRoute>
          } />
          {/* POS Checkout (actual POS UI) */}
          <Route path="/pos" element={
            <ProtectedRoute roles={['POS_ADMIN', 'SUPERADMIN']}>
              <POS />
            </ProtectedRoute>
          } />
          {/* POS Admin routes (back office) */}
          <Route path="/pos-admin/dashboard" element={
            <ProtectedRoute roles={['POS_ADMIN', 'SUPERADMIN']}>
              <POSDashboard />
            </ProtectedRoute>
          } />
          <Route path="/pos-admin/sales" element={
            <ProtectedRoute roles={['POS_ADMIN', 'SUPERADMIN']}>
              <POSSales />
            </ProtectedRoute>
          } />
          <Route path="/pos-admin/reports" element={
            <ProtectedRoute roles={['POS_ADMIN', 'SUPERADMIN']}>
              <POSReports />
            </ProtectedRoute>
          } />
        </Routes>
      </Box>
    </Box>
  );
}

export default function App() {
  return <AppRoutes />;
}
