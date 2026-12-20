import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** Datenbankverbindung, wie sie im ganzen Backend verwendet wird. */
export type Database = DatabaseSync

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    first_name    TEXT NOT NULL,
    last_name     TEXT NOT NULL,
    email         TEXT NOT NULL,
    phone         TEXT NOT NULL,
    birth_date    TEXT NOT NULL,
    street        TEXT NOT NULL,
    house_number  TEXT NOT NULL,
    postal_code   TEXT NOT NULL,
    city          TEXT NOT NULL,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS runs (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    duration_seconds INTEGER NOT NULL,
    rage_clicks      INTEGER NOT NULL,
    hints_used       INTEGER NOT NULL,
    medal            TEXT    NOT NULL,
    comment          TEXT    NOT NULL DEFAULT '',
    created_at       TEXT    NOT NULL
  );

  CREATE INDEX IF NOT EXISTS runs_duration ON runs(duration_seconds);
`

/**
 * Öffnet (bzw. erstellt) die SQLite-Datenbank und legt die Tabellen an.
 *
 * @param path Dateipfad der Datenbank oder `:memory:` für Tests
 * @returns Geöffnete Datenbankverbindung
 */
export function openDatabase(path: string): Database {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true })
  }

  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec(SCHEMA)
  return db
}
