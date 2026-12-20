import { createContext, useContext } from 'react'
import type { Credentials } from '../api/client'

/** Was der Auth-Kontext bereitstellt. */
export interface AuthContextValue {
  credentials: Credentials | null
  login: (credentials: Credentials) => void
  logout: () => void
}

/** React-Kontext für die Anmeldung. Wird von `AuthProvider` befüllt. */
export const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Zugriff auf Anmeldestatus, Login und Logout.
 *
 * @returns Aktueller Auth-Kontext
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden.')
  }
  return context
}
