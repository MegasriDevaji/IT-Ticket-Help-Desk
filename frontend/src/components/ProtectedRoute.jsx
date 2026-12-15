import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ roles }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  const role = String(user.role).toLowerCase()
  if (roles && !roles.includes(role === 'employee' ? 'user' : role)) return <Navigate to="/login" replace />
  return <Outlet />
}
