import type { Credentials } from '../api/client'

const STORAGE_KEY = 'wprg.auth'

/**
 * Speichert die Zugangsdaten für die aktuelle Browser-Sitzung.
 *
 * Basic Auth braucht das Passwort bei jeder Anfrage. `sessionStorage` wird
 * beim Schließen des Tabs gelöscht – ein Kompromiss zwischen Komfort und
 * Sicherheit, der im Projekttext diskutiert wird.
 *
 * @param credentials Benutzername und Passwort
 */
export function saveCredentials(credentials: Credentials): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(credentials))
}

/**
 * Liest die gespeicherten Zugangsdaten.
 *
 * @returns Zugangsdaten oder `null`, wenn niemand angemeldet ist
 */
export function loadCredentials(): Credentials | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'username' in parsed &&
      'password' in parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.password === 'string'
    ) {
      return { username: parsed.username, password: parsed.password }
    }
  } catch {
    // kaputte oder gesperrte Speicherdaten: wie abgemeldet behandeln
  }
  return null
}

/**
 * Löscht die gespeicherten Zugangsdaten (Abmelden).
 */
export function clearCredentials(): void {
  sessionStorage.removeItem(STORAGE_KEY)
}
