import request from 'supertest'
import { createApp } from '../src/app'
import { openDatabase } from '../src/db'

/** Ein Passwort, das alle Rätsel-Regeln erfüllt (11 Zeichen, Ziffern 7 + 8). */
export const GAME_PASSWORD = 'Xk7#Pz8Rtqm'

/** Frische App mit leerer Datenbank im Arbeitsspeicher. */
export function freshApp() {
  const db = openDatabase(':memory:')
  return { db, app: createApp(db) }
}

/** Basic-Auth-Header für Zugangsdaten. */
export function basic(username: string, password: string): string {
  return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`
}

/** Gültige Registrierungsdaten, einzelne Felder überschreibbar. */
export function registration(overrides: Record<string, unknown> = {}) {
  return {
    username: 'test_user_01',
    password: GAME_PASSWORD,
    firstName: 'Anna-Lena',
    lastName: 'Muster',
    email: 'Anna@Example.org',
    phone: '+49 1701234567',
    birthDate: '2001-04-23',
    address: { street: 'Badstraße', houseNumber: '35a', postalCode: '13357', city: 'Berlin' },
    ...overrides,
  }
}

/** Registriert einen Testnutzer und gibt Antwort und Auth-Header zurück. */
export async function registerUser(app: ReturnType<typeof freshApp>['app'], username = 'test_user_01') {
  const response = await request(app).post('/api/users').send(registration({ username }))
  return { response, username, auth: basic(username, GAME_PASSWORD) }
}
