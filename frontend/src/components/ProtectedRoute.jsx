import { Navigate, useLocation } from 'react-router-dom';
import { requireAuth } from '../auth';

export default function ProtectedRoute({ children }) {
  const { pathname, search } = useLocation();
  const target = ['/profile', '/reservations'].includes(pathname) ? '/login?redirect=' + encodeURIComponent(pathname + search) : '/login';
  return requireAuth() ? children : <Navigate to={target} replace />;
}
