import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps { roles?: string[]; children: React.ReactNode }

const ProtectedRoute = ({ roles = ['ADMIN'], children }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuth();
  
  // Must be authenticated
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  // Must be ADMIN role (web interface is admin-only)
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/login" replace />;
  }
  
  // Check additional role requirements if specified
  if (roles.length > 0 && user && !roles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default ProtectedRoute;
