import { Navigate, useLocation } from 'react-router-dom';
import { requireAuth } from '../auth';

export default function ProtectedRoute({ children }) {
  const { pathname } = useLocation();
  const target = ['/profile', '/reservations'].includes(pathname) ? '/login?redirect=' + encodeURIComponent(pathname) : '/login';
  return requireAuth() ? children : <Navigate to={target} replace />;
}
