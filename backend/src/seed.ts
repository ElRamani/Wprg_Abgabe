import { randomBytes } from 'node:crypto'
import { hashPassword } from './auth'
import type { Database } from './db'
import { createRun } from './repositories/runRepository'
import { countUsers, createUser } from './repositories/userRepository'

const DEMO_PLAYERS = [
  ['Gertrud_1947', 'Gertrud', 'Strobel'],
  ['klick_kevin9', 'Kevin', 'Klicker'],
  ['nie_wieder26', 'Nina', 'Wiedemann'],
  ['suppenkasper', 'Kasper', 'Suppe'],
  ['dreh_dieter7', 'Dieter', 'Scheibe'],
  ['agb_leser_42', 'Agnes', 'Leser'],
  ['rage_rita_13', 'Rita', 'Quittung'],
  ['globus_gunni', 'Günther', 'Globus'],
] as const

const COMMENTS = [
  'Nie wieder.',
  'Der Affe schuldet mir noch drei Buchstaben.',
  'Wer hat sich die Drehscheibe ausgedacht?',
  '',
  'Die Suppe ist kalt geworden.',
  'Ich habe die AGB tatsächlich gelesen.',
  '',
  'Ich wohne jetzt offiziell auf der Erde.',
]

/**
 * Füllt eine leere Datenbank mit Demo-Spielern, damit die Hall of Fame
 * sofort etwas zeigt. Ist schon ein Nutzer vorhanden, passiert nichts.
 * Die Demo-Passwörter sind zufällig – mit diesen Accounts kann sich niemand
 * anmelden.
 *
 * @param db Datenbankverbindung
 * @returns Anzahl angelegter Läufe
 */
export function seedDemoData(db: Database): number {
  if (countUsers(db) > 0) return 0

  let runs = 0
  DEMO_PLAYERS.forEach(([username, firstName, lastName], index) => {
    const user = createUser(db, {
      username,
      passwordHash: hashPassword(randomBytes(24).toString('hex')),
      firstName,
      lastName,
      email: `${username.toLowerCase()}@example.org`,
      phone: '+49 30123456',
      birthDate: `${1950 + index * 7}-0${1 + (index % 9)}-1${index % 10}`,
      address: { street: 'Musterstraße', houseNumber: String(index + 1), postalCode: '10115', city: 'Berlin' },
    })

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const seed = index * 3 + attempt
      createRun(db, {
        userId: user.id,
        durationSeconds: 540 + ((seed * 211) % 2100),
        rageClicks: (seed * 37) % 160,
        hintsUsed: (seed * 5) % 9,
        comment: COMMENTS[seed % COMMENTS.length],
        createdAt: new Date(Date.UTC(2026, 11, 1 + (seed % 18), 8 + (seed % 12))).toISOString(),
      })
      runs += 1
    }
  })
  return runs
}
