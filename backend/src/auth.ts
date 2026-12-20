import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { RequestHandler, Response } from 'express'
import type { Database } from './db'
import { HttpError } from './errors'
import { findUserByUsername, type User } from './repositories/userRepository'

const KEY_LENGTH = 32

/**
 * Hasht ein Passwort mit scrypt und zufälligem Salt.
 *
 * @param password Klartext-Passwort
 * @returns String im Format `scrypt$<salt>$<hash>` (hex)
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, KEY_LENGTH).toString('hex')
  return `scrypt$${salt}$${hash}`
}

/**
 * Prüft ein Passwort gegen einen mit {@link hashPassword} erzeugten Hash.
 * Der Vergleich ist zeitkonstant, um Timing-Angriffe zu erschweren.
 *
 * @param password Klartext-Passwort
 * @param stored Gespeicherter Hash
 * @returns `true`, wenn das Passwort passt
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) {
    return false
  }

  const expected = Buffer.from(hash, 'hex')
  const actual = scryptSync(password, salt, expected.length)
  return timingSafeEqual(expected, actual)
}

/**
 * Liest Benutzername und Passwort aus einem `Authorization: Basic …`-Header.
 *
 * @param header Wert des Authorization-Headers
 * @returns Zugangsdaten oder `null`, wenn der Header fehlt oder ungültig ist
 */
export function parseBasicAuth(header: string | undefined): { username: string; password: string } | null {
  if (!header) {
    return null
  }

  const [scheme, encoded] = header.split(' ')
  if (scheme?.toLowerCase() !== 'basic' || !encoded) {
    return null
  }

  const decoded = Buffer.from(encoded, 'base64').toString('utf8')
  const separator = decoded.indexOf(':')
  if (separator <= 0) {
    return null
  }

  return { username: decoded.slice(0, separator), password: decoded.slice(separator + 1) }
}

/**
 * Express-Middleware für HTTP Basic Authentication.
 *
 * Bei Erfolg liegt der angemeldete Nutzer in `response.locals.user`.
 * Fordert ein Browser-Skript an (Header `X-Requested-With`), wird kein
 * `WWW-Authenticate`-Header gesendet – sonst würde der Browser sein eigenes
 * Login-Popup über die Single-Page-App legen.
 *
 * @param db Datenbankverbindung
 * @returns Middleware, die nur angemeldete Anfragen durchlässt
 */
export function requireAuth(db: Database): RequestHandler {
  return (request, response, next) => {
    const credentials = parseBasicAuth(request.get('authorization'))
    const user = credentials ? findUserByUsername(db, credentials.username) : undefined

    if (!credentials || !user || !verifyPassword(credentials.password, user.passwordHash)) {
      if (!request.get('x-requested-with')) {
        response.set('WWW-Authenticate', 'Basic realm="WPRG", charset="UTF-8"')
      }
      next(new HttpError(401, 'Benutzername oder Passwort falsch.'))
      return
    }

    response.locals.user = user
    next()
  }
}

/**
 * Gibt den von {@link requireAuth} angemeldeten Nutzer zurück.
 *
 * @param response Express-Response der aktuellen Anfrage
 * @returns Angemeldeter Nutzer
 */
export function currentUser(response: Response): User {
  const user = response.locals.user as User | undefined
  if (!user) {
    throw new HttpError(401, 'Nicht angemeldet.')
  }
  return user
}
