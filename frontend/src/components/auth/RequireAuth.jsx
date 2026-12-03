import { Navigate, Outlet } from 'react-router-dom'
import { getSession } from '../../lib/backendAdapter'

export function RequireAuth({ allowedRoles }) {
  const session = getSession()

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return (
      <Navigate
        to={session.role === 'INSTRUCTOR' ? '/instructor/courses' : '/courses'}
        replace
      />
    )
  }

  return <Outlet />
}
