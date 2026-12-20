import type { Address } from '../api/endpoints'
import { PUZZLE_IDS, type PuzzleId } from './puzzles'

/** Die Daten, die die Rätsel einsammeln. */
export interface GameData {
  firstName?: string
  lastName?: string
  username?: string
  birthDate?: string
  phone?: string
  email?: string
  address?: Address
}

/**
 * Spielstand im `localStorage`. Das Passwort gehört nicht dazu, es liegt
 * nur im `sessionStorage` (siehe {@link savePassword}).
 */
export interface GameState {
  version: 2
  /** Startzeitpunkt in Millisekunden seit 1970. */
  startedAt: number
  rageClicks: number
  hintsUsed: number
  solved: PuzzleId[]
  data: GameData
  /** Zwischenstände der Rätsel, z. B. der geklaute Benutzername. */
  drafts: Partial<Record<PuzzleId, unknown>>
}

const GAME_KEY = 'accounthoelle.game'
const PASSWORD_KEY = 'accounthoelle.password'

function isGameState(value: unknown): value is GameState {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<GameState>
  return (
    state.version === 2 &&
    typeof state.startedAt === 'number' &&
    typeof state.rageClicks === 'number' &&
    typeof state.hintsUsed === 'number' &&
    Array.isArray(state.solved) &&
    state.solved.every((id) => (PUZZLE_IDS as readonly string[]).includes(id)) &&
    typeof state.data === 'object' &&
    state.data !== null &&
    typeof state.drafts === 'object' &&
    state.drafts !== null
  )
}

/**
 * **Create** – legt einen neuen Spielstand an und speichert ihn.
 *
 * @param now Startzeitpunkt (für Tests überschreibbar)
 * @returns Der neue Spielstand
 */
export function createGame(now = Date.now()): GameState {
  const state: GameState = { version: 2, startedAt: now, rageClicks: 0, hintsUsed: 0, solved: [], data: {}, drafts: {} }
  localStorage.setItem(GAME_KEY, JSON.stringify(state))
  clearPassword()
  return state
}

/**
 * **Read** – liest den gespeicherten Spielstand.
 *
 * Ist das Passwort-Rätsel gelöst, das Passwort aber nicht mehr im
 * `sessionStorage` (Tab war geschlossen), gilt das Rätsel wieder als offen.
 *
 * @returns Spielstand oder `null`, wenn keiner existiert oder er kaputt ist
 */
export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(GAME_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (!isGameState(parsed)) return null
    if (parsed.solved.includes('password') && !loadPassword()) {
      return { ...parsed, solved: parsed.solved.filter((id) => id !== 'password') }
    }
    return parsed
  } catch {
    return null
  }
}

/**
 * **Update** – ändert Teile des Spielstands.
 *
 * @param change Funktion, die aus dem alten den neuen Stand macht
 * @returns Der neue Spielstand oder `null`, wenn kein Spiel läuft
 */
export function updateGame(change: (state: GameState) => GameState): GameState | null {
  const current = loadGame()
  if (!current) return null
  const next = change(current)
  localStorage.setItem(GAME_KEY, JSON.stringify(next))
  return next
}

/**
 * **Delete** – löscht Spielstand und Passwort (Ziel erreicht oder aufgegeben).
 */
export function deleteGame(): void {
  localStorage.removeItem(GAME_KEY)
  clearPassword()
}

/**
 * Spielzeit in ganzen Sekunden (mindestens 1).
 *
 * @param state Spielstand
 * @param now Aktueller Zeitpunkt
 * @returns Vergangene Sekunden seit dem Start
 */
export function elapsedSeconds(state: Pick<GameState, 'startedAt'>, now = Date.now()): number {
  return Math.max(1, Math.round((now - state.startedAt) / 1000))
}

/**
 * Merkt sich das Rätsel-Passwort bis zur Registrierung. Der `sessionStorage`
 * überlebt ein Neuladen, wird aber beim Schließen des Tabs gelöscht.
 *
 * @param password Das Passwort aus dem Rätsel
 */
export function savePassword(password: string): void {
  sessionStorage.setItem(PASSWORD_KEY, password)
}

/**
 * Liest das gemerkte Rätsel-Passwort.
 *
 * @returns Passwort oder `null`
 */
export function loadPassword(): string | null {
  try {
    return sessionStorage.getItem(PASSWORD_KEY)
  } catch {
    return null
  }
}

/**
 * Vergisst das Rätsel-Passwort.
 */
export function clearPassword(): void {
  sessionStorage.removeItem(PASSWORD_KEY)
}
