import { Navigate, useLocation } from 'react-router-dom';
import { requireAuth } from '../auth';
export default function ProtectedRoute({children}){const location=useLocation();return requireAuth()?children:<Navigate to="/login" state={{from:location.pathname+location.search}} replace/>;}
