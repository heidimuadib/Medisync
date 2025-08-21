import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps { 
  roles?: string[]; 
  children: React.ReactNode;
  requireAuth?: boolean;
}

const ProtectedRoute = ({ roles = [], requireAuth = true, children }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuth();
  
  // Must be authenticated if required
  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // If no specific roles required, just check authentication
  if (roles.length === 0) {
    return <>{children}</>;
  }
  
  // Must have one of the required roles
  if (user && !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default ProtectedRoute;

