import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import React from 'react';

interface ProtectedRouteProps { 
  roles?: string[]; 
  children: React.ReactNode;
  requireAuth?: boolean;
}

const ProtectedRoute = ({ roles = [], requireAuth = true, children }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuth();
  
  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (roles.length === 0) {
    return <>{children}</>;
  }
  
  if (user && !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default ProtectedRoute;


