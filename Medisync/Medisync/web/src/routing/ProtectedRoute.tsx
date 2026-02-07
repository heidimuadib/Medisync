import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import React from 'react';

interface ProtectedRouteProps { 
  roles?: string[]; 
  children: React.ReactNode;
  requireAuth?: boolean;
}

const ProtectedRoute = ({ roles = [], requireAuth = true, children }: ProtectedRouteProps) => {
  const { isAuthenticated, user, isInitializing } = useAuth();
  
  // Wait for auth hydration on hard refresh to avoid redirecting prematurely
  if (requireAuth && isInitializing) {
    return null;
  }

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (roles.length === 0) {
    return <>{children}</>;
  }
  
  if (user && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default ProtectedRoute;


