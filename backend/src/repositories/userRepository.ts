import type { Database } from '../db'

/** Anschrift eines Nutzers. */
export interface Address {
  street: string
  houseNumber: string
  postalCode: string
  city: string
}

/** Ein gespeicherter Nutzer (inklusive Passwort-Hash – nie direkt ausliefern!). */
export interface User {
  id: number
  username: string
  passwordHash: string
  firstName: string
  lastName: string
  email: string
  phone: string
  birthDate: string
  address: Address
  createdAt: string
}

/** Daten zum Anlegen eines Nutzers. */
export type NewUser = Omit<User, 'id' | 'createdAt'>

/** Felder, die nachträglich geändert werden dürfen. */
export interface UserChanges {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  address?: Partial<Address>
}

interface UserRow {
  id: number
  username: string
  password_hash: string
  first_name: string
  last_name: string
  email: string
  phone: string
  birth_date: string
  street: string
  house_number: string
  postal_code: string
  city: string
  created_at: string
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    birthDate: row.birth_date,
    address: {
      street: row.street,
      houseNumber: row.house_number,
      postalCode: row.postal_code,
      city: row.city,
    },
    createdAt: row.created_at,
  }
}

/**
 * Sucht einen Nutzer anhand des Benutzernamens (Groß-/Kleinschreibung egal).
 *
 * @param db Datenbankverbindung
 * @param username Benutzername
 * @returns Nutzer oder `undefined`
 */
export function findUserByUsername(db: Database, username: string): User | undefined {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined
  return row ? toUser(row) : undefined
}

/**
 * Sucht einen Nutzer anhand der ID.
 *
 * @param db Datenbankverbindung
 * @param id Nutzer-ID
 * @returns Nutzer oder `undefined`
 */
export function findUserById(db: Database, id: number): User | undefined {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
  return row ? toUser(row) : undefined
}

/**
 * Legt einen neuen Nutzer an.
 *
 * @param db Datenbankverbindung
 * @param user Nutzerdaten mit bereits gehashtem Passwort
 * @returns Der gespeicherte Nutzer
 */
export function createUser(db: Database, user: NewUser): User {
  const result = db
    .prepare(
      `INSERT INTO users (username, password_hash, first_name, last_name, email, phone, birth_date,
                          street, house_number, postal_code, city, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      user.username,
      user.passwordHash,
      user.firstName,
      user.lastName,
      user.email,
      user.phone,
      user.birthDate,
      user.address.street,
      user.address.houseNumber,
      user.address.postalCode,
      user.address.city,
      new Date().toISOString(),
    )
  return findUserById(db, Number(result.lastInsertRowid)) as User
}

/**
 * Ändert einzelne Felder eines Nutzers.
 *
 * @param db Datenbankverbindung
 * @param user Aktueller Stand des Nutzers
 * @param changes Zu ändernde Felder
 * @returns Der aktualisierte Nutzer
 */
export function updateUser(db: Database, user: User, changes: UserChanges): User {
  const next = { ...user, ...changes, address: { ...user.address, ...changes.address } }
  db.prepare(
    `UPDATE users SET first_name = ?, last_name = ?, email = ?, phone = ?,
                      street = ?, house_number = ?, postal_code = ?, city = ?
     WHERE id = ?`,
  ).run(
    next.firstName,
    next.lastName,
    next.email,
    next.phone,
    next.address.street,
    next.address.houseNumber,
    next.address.postalCode,
    next.address.city,
    user.id,
  )
  return findUserById(db, user.id) as User
}

/**
 * Ersetzt den Passwort-Hash eines Nutzers.
 *
 * @param db Datenbankverbindung
 * @param id Nutzer-ID
 * @param passwordHash Neuer Hash
 */
export function updatePasswordHash(db: Database, id: number, passwordHash: string): void {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id)
}

/**
 * Löscht einen Nutzer samt aller seiner Läufe.
 *
 * @param db Datenbankverbindung
 * @param id Nutzer-ID
 */
export function deleteUser(db: Database, id: number): void {
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
}

/**
 * Zählt alle registrierten Nutzer.
 *
 * @param db Datenbankverbindung
 * @returns Anzahl der Nutzer
 */
export function countUsers(db: Database): number {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  return row.count
}
