/** Zugangsdaten für HTTP Basic Auth. */
export interface Credentials {
  username: string
  password: string
}

/** Fehler, den die API im Format `{ error: { status, message, details } }` meldet. */
export class ApiError extends Error {
  readonly status: number
  readonly details?: unknown

  /**
   * @param status HTTP-Statuscode
   * @param message Fehlermeldung vom Server (oder eine eigene)
   * @param details Zusatzinfos vom Server, z. B. das fehlerhafte Feld
   */
  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/** Optionen für {@link apiRequest}. */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  credentials?: Credentials | null
  signal?: AbortSignal
}

/**
 * Kodiert Zugangsdaten für den `Authorization`-Header. `btoa` kann nur
 * Latin-1, deshalb wird erst in UTF-8 umgewandelt – sonst scheitern
 * Passwörter mit Emoji (und die verlangt das Spiel).
 *
 * @param credentials Benutzername und Passwort
 * @returns Headerwert `Basic …`
 */
export function basicAuthHeader(credentials: Credentials): string {
  const bytes = new TextEncoder().encode(`${credentials.username}:${credentials.password}`)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return `Basic ${btoa(binary)}`
}

function errorFromBody(status: number, body: unknown): ApiError {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const error = (body as { error: { message?: unknown; details?: unknown } }).error
    if (typeof error.message === 'string') {
      return new ApiError(status, error.message, error.details)
    }
  }
  return new ApiError(status, `Der Server antwortet mit HTTP ${status}.`)
}

/**
 * Schickt eine Anfrage an die eigene API und gibt die JSON-Antwort zurück.
 *
 * Setzt `X-Requested-With`, damit der Server bei 401 kein Browser-Login-Popup
 * auslöst, und wirft bei jedem Fehlerstatus einen {@link ApiError}.
 *
 * @param path Pfad ab `/api`, z. B. `/runs?page=2`
 * @param options Methode, Body, Zugangsdaten und Abbruchsignal
 * @returns Die geparste Antwort (bei 204 `undefined`)
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'fetch',
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (options.credentials) {
    headers.Authorization = basicAuthHeader(options.credentials)
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(0, 'Der Server ist nicht erreichbar. Läuft das Backend?')
  }

  if (response.status === 204) {
    return undefined as T
  }

  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw errorFromBody(response.status, body)
  }
  return body as T
}

/**
 * Wandelt einen beliebigen Fehler in einen anzeigbaren Text um.
 *
 * @param error Gefangener Fehler
 * @returns Fehlermeldung für die Oberfläche
 */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Unbekannter Fehler.'
}

/**
 * Gibt an, ob ein Fehler nur ein abgebrochener Request ist (z. B. beim Seitenwechsel).
 *
 * @param error Gefangener Fehler
 * @returns `true` bei AbortError
 */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
