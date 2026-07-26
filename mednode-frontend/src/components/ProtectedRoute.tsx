import { Navigate, Outlet } from 'react-router-dom';
import { getUserRole, isLoggedIn } from '../services/authService';

interface ProtectedRouteProps {
  requiredRole?: string;
}

export default function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  if (requiredRole && getUserRole() !== requiredRole) return <Navigate to="/login" replace />;
  return <Outlet />;
}
