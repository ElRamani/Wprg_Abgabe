import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { Credentials } from '../api/client'
import { AuthContext } from './authContext'
import { clearCredentials, loadCredentials, saveCredentials } from './credentials'

/**
 * Stellt den Anmeldestatus für die ganze App bereit und hält ihn mit dem
 * `sessionStorage` synchron.
 *
 * @param props.children Die App
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<Credentials | null>(() => loadCredentials())

  const login = useCallback((next: Credentials) => {
    saveCredentials(next)
    setCredentials(next)
  }, [])

  const logout = useCallback(() => {
    clearCredentials()
    setCredentials(null)
  }, [])

  const value = useMemo(() => ({ credentials, login, logout }), [credentials, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
