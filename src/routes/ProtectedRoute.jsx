import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { HOME_BY_ROLE } from '../constants/roles';

// UI convenience only. Real protection is Row Level Security in the database.
export default function ProtectedRoute({ roles }) {
  const profile = useSelector((state) => state.auth.profile);
  if (!profile) return <Navigate to="/login" replace />;
  if (!roles.includes(profile.role)) return <Navigate to={HOME_BY_ROLE[profile.role]} replace />;
  return <Outlet />;
}
