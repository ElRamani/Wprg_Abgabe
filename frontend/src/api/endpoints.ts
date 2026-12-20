import { apiRequest, type Credentials } from './client'

/** Ein Link im Sinne von HATEOAS. */
export interface Link {
  href: string
}

/** Medaille eines Laufs. */
export type Medal = 'gold' | 'silber' | 'bronze'

/** Anschrift eines Nutzers. */
export interface Address {
  street: string
  houseNumber: string
  postalCode: string
  city: string
}

/** Profil des angemeldeten Nutzers. */
export interface User {
  id: number
  username: string
  firstName: string
  lastName: string
  email: string
  phone: string
  birthDate: string
  address: Address
  createdAt: string
}

/** Ein Lauf in der Hall of Fame. */
export interface Run {
  id: number
  userId: number
  username: string
  durationSeconds: number
  rageClicks: number
  hintsUsed: number
  medal: Medal
  comment: string
  createdAt: string
  rank: number
}

/** Eine Seite der Hall of Fame. */
export interface RunPage {
  items: Run[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  _links: { self: Link; first: Link; last: Link; prev?: Link; next?: Link }
}

/** Filter, Sortierung und Seite für {@link listRuns}. */
export interface RunFilter {
  page?: number
  pageSize?: number
  username?: string
  medal?: Medal | ''
  maxDuration?: number
  minRage?: number
  maxHints?: number
  sort?: 'durationSeconds' | 'rageClicks' | 'hintsUsed' | 'createdAt'
  order?: 'asc' | 'desc'
}

/** Ergebnis einer Passwortregel. */
export interface PasswordRuleResult {
  id: string
  description: string
  passed: boolean
}

/** Eine Stadt mit Koordinaten. */
export interface City {
  name: string
  country: string
  lat: number
  lon: number
}

/** Alles, was für die Registrierung gebraucht wird. */
export interface Registration {
  username: string
  password: string
  firstName: string
  lastName: string
  email: string
  phone: string
  birthDate: string
  address: Address
}

/** Änderbare Profilfelder. */
export type ProfileChanges = Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'phone'>> & {
  address?: Partial<Address>
}

/**
 * `GET /api/health` – läuft das Backend?
 *
 * @param signal Abbruchsignal
 * @returns `{ status: 'ok' }`
 */
export function getHealth(signal?: AbortSignal): Promise<{ status: string }> {
  return apiRequest('/health', { signal })
}

/**
 * `GET /api/usernames/:username` – ist der Name gültig und frei?
 *
 * @param username Gewünschter Benutzername
 * @returns Verfügbarkeit und Begründung
 */
export function checkUsername(username: string): Promise<{ username: string; available: boolean; reason: string }> {
  return apiRequest(`/usernames/${encodeURIComponent(username)}`)
}

/**
 * `POST /api/password-validations` – prüft ein Passwort gegen die Rätsel-Regeln.
 *
 * @param password Zu prüfendes Passwort
 * @param signal Abbruchsignal
 * @returns Ergebnis pro Regel
 */
export function validatePassword(
  password: string,
  signal?: AbortSignal,
): Promise<{ valid: boolean; rules: PasswordRuleResult[] }> {
  return apiRequest('/password-validations', { method: 'POST', body: { password }, signal })
}

/**
 * `GET /api/cities?search=` – Städte für die Adresse und den Globus.
 *
 * @param search Anfang des Stadtnamens
 * @param signal Abbruchsignal
 * @returns Passende Städte mit Koordinaten
 */
export function searchCities(search: string, signal?: AbortSignal): Promise<{ items: City[] }> {
  return apiRequest(`/cities?search=${encodeURIComponent(search)}&limit=8`, { signal })
}

/**
 * `POST /api/users` – legt den Account an. Das Ziel des Spiels.
 *
 * @param registration Alle Daten aus den Rätseln
 * @returns Das neue Profil
 */
export function registerUser(registration: Registration): Promise<User> {
  return apiRequest('/users', { method: 'POST', body: registration })
}

/**
 * `GET /api/users/me` – eigenes Profil; dient auch als Login-Prüfung.
 *
 * @param credentials Zugangsdaten
 * @param signal Abbruchsignal
 * @returns Das Profil
 */
export function getMe(credentials: Credentials, signal?: AbortSignal): Promise<User> {
  return apiRequest('/users/me', { credentials, signal })
}

/**
 * `PATCH /api/users/me` – ändert Profilfelder.
 *
 * @param credentials Zugangsdaten
 * @param changes Zu ändernde Felder
 * @returns Das aktualisierte Profil
 */
export function updateMe(credentials: Credentials, changes: ProfileChanges): Promise<User> {
  return apiRequest('/users/me', { method: 'PATCH', body: changes, credentials })
}

/**
 * `PUT /api/users/me/password` – ersetzt das Rätsel-Passwort durch ein normales.
 *
 * @param credentials Aktuelle Zugangsdaten
 * @param password Neues Passwort
 */
export function changePassword(credentials: Credentials, password: string): Promise<void> {
  return apiRequest('/users/me/password', { method: 'PUT', body: { password }, credentials })
}

/**
 * `DELETE /api/users/me` – löscht den Account samt Läufen.
 *
 * @param credentials Zugangsdaten
 */
export function deleteMe(credentials: Credentials): Promise<void> {
  return apiRequest('/users/me', { method: 'DELETE', credentials })
}

/**
 * Baut den Query-String für {@link listRuns}. Leere Werte fallen weg.
 *
 * @param filter Filter, Sortierung und Seite
 * @returns Query-String ohne `?`
 */
export function runFilterToQuery(filter: RunFilter): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filter)) {
    if (value !== undefined && value !== '' && !(typeof value === 'number' && Number.isNaN(value))) {
      params.set(key, String(value))
    }
  }
  return params.toString()
}

/**
 * `GET /api/runs` – Hall of Fame mit Seiten, Filtern und Sortierung.
 *
 * @param filter Filter, Sortierung und Seite
 * @param signal Abbruchsignal
 * @returns Eine Seite der Läufe
 */
export function listRuns(filter: RunFilter, signal?: AbortSignal): Promise<RunPage> {
  return apiRequest(`/runs?${runFilterToQuery(filter)}`, { signal })
}

/**
 * `GET /api/runs/:id` – ein einzelner Lauf.
 *
 * @param id Lauf-ID
 * @param signal Abbruchsignal
 * @returns Der Lauf
 */
export function getRun(id: number, signal?: AbortSignal): Promise<Run> {
  return apiRequest(`/runs/${id}`, { signal })
}

/**
 * `POST /api/runs` – speichert den eigenen Lauf.
 *
 * @param credentials Zugangsdaten
 * @param run Zeit, Rage-Klicks und benutzte Tipps
 * @returns Der gespeicherte Lauf mit Medaille und Platz
 */
export function createRun(
  credentials: Credentials,
  run: { durationSeconds: number; rageClicks: number; hintsUsed: number },
): Promise<Run> {
  return apiRequest('/runs', { method: 'POST', body: run, credentials })
}

/**
 * `PATCH /api/runs/:id` – ändert den Kommentar eines eigenen Laufs.
 *
 * @param credentials Zugangsdaten
 * @param id Lauf-ID
 * @param comment Neuer Kommentar (höchstens 140 Zeichen)
 * @returns Der aktualisierte Lauf
 */
export function updateRunComment(credentials: Credentials, id: number, comment: string): Promise<Run> {
  return apiRequest(`/runs/${id}`, { method: 'PATCH', body: { comment }, credentials })
}

/**
 * `DELETE /api/runs/:id` – löscht einen eigenen Lauf.
 *
 * @param credentials Zugangsdaten
 * @param id Lauf-ID
 */
export function deleteRun(credentials: Credentials, id: number): Promise<void> {
  return apiRequest(`/runs/${id}`, { method: 'DELETE', credentials })
}
