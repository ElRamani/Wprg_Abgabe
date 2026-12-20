import type { SQLInputValue } from 'node:sqlite'
import type { Database } from '../db'
import { medalForDuration, type Medal } from '../domain/rules'

/** Ein abgeschlossener Spieldurchlauf in der Hall of Fame. */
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
  /** Platz in der Gesamtwertung nach Zeit (1 = schnellster Lauf). */
  rank: number
}

/** Felder, nach denen die Liste sortiert werden darf. */
export const RUN_SORT_FIELDS = ['durationSeconds', 'rageClicks', 'hintsUsed', 'createdAt'] as const

/** Sortierfeld der Lauf-Liste. */
export type RunSortField = (typeof RUN_SORT_FIELDS)[number]

/** Filter, Sortierung und Seite für die Lauf-Liste. */
export interface RunQuery {
  page: number
  pageSize: number
  username?: string
  medal?: Medal
  maxDuration?: number
  minRage?: number
  maxRage?: number
  maxHints?: number
  sort: RunSortField
  order: 'asc' | 'desc'
}

interface RunRow {
  id: number
  user_id: number
  username: string
  duration_seconds: number
  rage_clicks: number
  hints_used: number
  medal: Medal
  comment: string
  created_at: string
  rank: number
}

const SORT_COLUMNS: Record<RunSortField, string> = {
  durationSeconds: 'r.duration_seconds',
  rageClicks: 'r.rage_clicks',
  hintsUsed: 'r.hints_used',
  createdAt: 'r.created_at',
}

const SELECT_RUN = `
  SELECT r.*, u.username,
         (SELECT COUNT(*) + 1 FROM runs faster WHERE faster.duration_seconds < r.duration_seconds) AS rank
  FROM runs r
  JOIN users u ON u.id = r.user_id
`

function toRun(row: RunRow): Run {
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username,
    durationSeconds: row.duration_seconds,
    rageClicks: row.rage_clicks,
    hintsUsed: row.hints_used,
    medal: row.medal,
    comment: row.comment,
    createdAt: row.created_at,
    rank: row.rank,
  }
}

/**
 * Sucht einen Lauf anhand der ID.
 *
 * @param db Datenbankverbindung
 * @param id Lauf-ID
 * @returns Lauf oder `undefined`
 */
export function findRunById(db: Database, id: number): Run | undefined {
  const row = db.prepare(`${SELECT_RUN} WHERE r.id = ?`).get(id) as RunRow | undefined
  return row ? toRun(row) : undefined
}

/**
 * Liefert eine gefilterte und sortierte Seite der Läufe.
 *
 * @param db Datenbankverbindung
 * @param query Filter, Sortierung und Seite
 * @returns Läufe der Seite und Anzahl aller Treffer
 */
export function listRuns(db: Database, query: RunQuery): { items: Run[]; total: number } {
  const conditions: string[] = []
  const params: SQLInputValue[] = []

  if (query.username) {
    conditions.push("u.username LIKE ? ESCAPE '\\'")
    params.push(`%${query.username.replace(/[\\%_]/g, (char) => `\\${char}`)}%`)
  }
  if (query.medal) {
    conditions.push('r.medal = ?')
    params.push(query.medal)
  }
  if (query.maxDuration !== undefined) {
    conditions.push('r.duration_seconds <= ?')
    params.push(query.maxDuration)
  }
  if (query.minRage !== undefined) {
    conditions.push('r.rage_clicks >= ?')
    params.push(query.minRage)
  }
  if (query.maxRage !== undefined) {
    conditions.push('r.rage_clicks <= ?')
    params.push(query.maxRage)
  }
  if (query.maxHints !== undefined) {
    conditions.push('r.hints_used <= ?')
    params.push(query.maxHints)
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const order = `${SORT_COLUMNS[query.sort]} ${query.order === 'desc' ? 'DESC' : 'ASC'}, r.id ASC`

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM runs r JOIN users u ON u.id = r.user_id ${where}`)
    .get(...params) as { total: number }

  const rows = db
    .prepare(`${SELECT_RUN} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as RunRow[]

  return { items: rows.map(toRun), total }
}

/**
 * Speichert einen neuen Lauf. Die Medaille wird aus der Zeit berechnet.
 *
 * @param db Datenbankverbindung
 * @param run Nutzer, Zeit, Rage-Klicks, benutzte Tipps und Kommentar
 * @returns Der gespeicherte Lauf
 */
export function createRun(
  db: Database,
  run: { userId: number; durationSeconds: number; rageClicks: number; hintsUsed: number; comment: string; createdAt?: string },
): Run {
  const result = db
    .prepare(
      `INSERT INTO runs (user_id, duration_seconds, rage_clicks, hints_used, medal, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      run.userId,
      run.durationSeconds,
      run.rageClicks,
      run.hintsUsed,
      medalForDuration(run.durationSeconds),
      run.comment,
      run.createdAt ?? new Date().toISOString(),
    )
  return findRunById(db, Number(result.lastInsertRowid)) as Run
}

/**
 * Ändert den Kommentar eines Laufs.
 *
 * @param db Datenbankverbindung
 * @param id Lauf-ID
 * @param comment Neuer Kommentar
 * @returns Der aktualisierte Lauf
 */
export function updateRunComment(db: Database, id: number, comment: string): Run {
  db.prepare('UPDATE runs SET comment = ? WHERE id = ?').run(comment, id)
  return findRunById(db, id) as Run
}

/**
 * Löscht einen Lauf.
 *
 * @param db Datenbankverbindung
 * @param id Lauf-ID
 */
export function deleteRun(db: Database, id: number): void {
  db.prepare('DELETE FROM runs WHERE id = ?').run(id)
}
