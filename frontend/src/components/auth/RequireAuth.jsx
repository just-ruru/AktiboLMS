import { Navigate, Outlet } from 'react-router-dom'
import { getSession } from '../../lib/backendAdapter'

/**
 * Route guard that renders its nested route only for an active session and,
 * when supplied, a role in `allowedRoles`; otherwise redirects to login/home.
 */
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
