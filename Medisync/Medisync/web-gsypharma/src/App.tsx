import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import { LandingPage } from "./screens/landing/LandingPage";
import { AuthScreen } from "./screens/auth/AuthScreen";
import { PatientLayout } from "./screens/patient/queue/PatientLayout";
import { PatientQueueScreen } from "./screens/patient/queue/PatientQueueScreen";
import { PatientAppointmentScreen } from "./screens/patient/appointment/PatientAppointmentScreen";
import { PatientDashboardDirector } from "./screens/patient/dashboard/director/PatientDashboardDirector";
import { DoctorDashboardDirector } from "./screens/doctor/dashboard/director/DoctorDashboardDirector";
import { DoctorQueueScreen } from "./screens/doctor/DoctorQueueScreen";
import DoctorAppointmentScreen from "./screens/doctor/appointment/DoctorAppointmentScreen";
import { DoctorLayout } from "./screens/doctor/DoctorLayout";
import { DoctorRecordsScreen } from "./screens/doctor/records/DoctorRecordsScreen";
import { DoctorProfileScreen } from "./screens/doctor/profile/DoctorProfileScreen";
import { StaffLayout } from "./screens/staff/StaffLayout";
import { StaffDashboardScreen } from "./screens/staff/dashboard/StaffDashboardScreen";
import { StaffAppointmentScreen } from "./screens/staff/appointment/StaffAppointmentScreen";
import { StaffQueueScreen } from "./screens/staff/queue/StaffQueueScreen";
import { StaffVitalsScreen } from "./screens/staff/vitals/StaffVitalsScreen";
import { StaffProfileManagement as StaffProfileScreen } from "./screens/staff/profile/StaffProfileManagement";
import { QueueDisplayPage } from "./modules/queueing/pages/QueueDisplayPage";
import { PatientProfileScreen } from "./screens/patient/profile/PatientProfileScreen";
import ProfileCompletionScreen from "./screens/auth/ProfileCompletionScreen";
import { MessagingPage } from "./modules/messaging";
import "./index.css";

/**
 * ProtectedRoute Component
 * Redirects to landing page if no token is found in localStorage
 */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthScreen initialMode="login" />} />
        <Route
          path="/register"
          element={<AuthScreen initialMode="register" />}
        />
        <Route path="/queue-display" element={<QueueDisplayPage />} />
        <Route path="/profile-completion" element={
          <ProtectedRoute>
            <ProfileCompletionScreen />
          </ProtectedRoute>
        } />

        {/* Patient Routes wrapped in Sidebar Layout */}
        <Route path="/patient" element={
          <ProtectedRoute>
            <PatientLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboardDirector />} />
          <Route path="queue" element={<PatientQueueScreen />} />
          {/* Add dummy routes for now to avoid 404s if clicked */}
          <Route path="appointments" element={<PatientAppointmentScreen />} />
          <Route path="messages" element={<MessagingPage userRole="PATIENT" />} />
          <Route
            path="vitals"
            element={
              <Box sx={{ p: 4 }}>
                <Typography variant="h4" color="white">
                  Vitals Coming Soon
                </Typography>
              </Box>
            }
          />
          <Route
            path="profile"
            element={<PatientProfileScreen />}
          />
        </Route>

        {/* Doctor Routes wrapped in Sidebar Layout */}
        <Route path="/doctor" element={
          <ProtectedRoute>
            <DoctorLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboardDirector />} />
          <Route path="appointments" element={<DoctorAppointmentScreen />} />
          <Route path="queue" element={<DoctorQueueScreen />} />
          <Route path="records" element={<DoctorRecordsScreen />} />
          <Route path="messages" element={<MessagingPage userRole="DOCTOR" />} />
          <Route
            path="profile"
            element={<DoctorProfileScreen />}
          />
        </Route>

        {/* Staff Routes wrapped in Sidebar Layout */}
        <Route path="/staff" element={
          <ProtectedRoute>
            <StaffLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboardScreen />} />
          <Route path="appointment" element={<StaffAppointmentScreen />} />
          <Route path="queue" element={<StaffQueueScreen />} />
          <Route path="vitals" element={<StaffVitalsScreen />} />
          <Route path="messages" element={<MessagingPage userRole="STAFF" />} />
          <Route path="profile" element={<StaffProfileScreen />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
