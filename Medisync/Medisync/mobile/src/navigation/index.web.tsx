import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.web';
import LoginScreen from '../screens/lsmobileandweb/mobandweb/LoginScreen';
import RegisterScreen from '../screens/lsmobileandweb/mobandweb/RegisterScreen';
import ForgotPasswordScreen from '../screens/lsmobileandweb/mobandweb/ForgotPasswordScreen';
import ResendPasswordScreen from '../screens/lsmobileandweb/mobandweb/ResendPasswordScreen';
import EmailVerificationScreen from '../screens/lsmobileandweb/mobandweb/EmailVerificationScreen';
import ResendVerificationScreen from '../screens/lsmobileandweb/mobandweb/ResendVerificationScreen';
import ProfileCompletionScreen from '../screens/lsmobileandweb/mobandweb/ProfileCompletionScreen';
import DoctorWebNavigator from './web/DoctorWebNavigator';
import PatientWebNavigator from './web/PatientWebNavigator';
import StaffWebNavigator from './web/StaffWebNavigator';
import ProfileScreen from '../screens/sharedprofile/ProfileScreen';
import IncomingCallHandler from '../components/IncomingCallHandler';
import { WebNavProvider } from './web/WebNavContext';

function ProtectedRoute({ children, requiredRole }: { children: React.ReactNode; requiredRole?: string }) {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
}

export default function RootNavigator() {
  const { isAuthenticated, user, isInitializing } = useAuth();
  
  // Show loading while initializing
  if (isInitializing) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#F9FAFB',
        fontSize: '18px',
        color: '#3B82F6'
      }}>
        Loading...
      </div>
    );
  }
  
  return (
    <WebNavProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={
          !isAuthenticated ? <LoginScreen /> : <Navigate to="/" replace />
        } />
        <Route path="/register" element={
          !isAuthenticated ? <RegisterScreen /> : <Navigate to="/" replace />
        } />
        <Route path="/forgot-password" element={
          !isAuthenticated ? <ForgotPasswordScreen /> : <Navigate to="/" replace />
        } />
        <Route path="/email-verification" element={
          !isAuthenticated ? <EmailVerificationScreen /> : <Navigate to="/" replace />
        } />
        <Route path="/resend-verification" element={
          !isAuthenticated ? <ResendVerificationScreen /> : <Navigate to="/" replace />
        } />
        <Route path="/reset-password" element={
          !isAuthenticated ? <ResendPasswordScreen /> : <Navigate to="/" replace />
        } />
        
        {/* Protected routes */}
        <Route path="/" element={
          <ProtectedRoute>
            {user?.role === 'PATIENT' && !user?.profile_completed ? (
              <ProfileCompletionScreen />
            ) : (
              user?.role === 'DOCTOR' ? <DoctorWebNavigator /> : 
              user?.role === 'STAFF' ? <StaffWebNavigator /> : 
              <PatientWebNavigator />
            )}
          </ProtectedRoute>
        } />

        {/* Profile route */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfileScreen />
          </ProtectedRoute>
        } />
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <IncomingCallHandler />
    </WebNavProvider>
  );
}
