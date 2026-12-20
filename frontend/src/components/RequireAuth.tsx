import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/authContext'

/**
 * Schickt nicht angemeldete Besucher zum Login und merkt sich, wohin sie wollten.
 *
 * @param props.children Geschützter Inhalt
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { credentials } = useAuth()
  const location = useLocation()

  if (!credentials) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
