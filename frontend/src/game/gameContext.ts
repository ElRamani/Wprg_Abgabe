import { createContext, useContext } from 'react'
import type { GameData, GameState } from './gameStorage'
import type { PuzzleId } from './puzzles'

/** Was der Spiel-Kontext bereitstellt. */
export interface GameContextValue {
  game: GameState | null
  startGame: () => void
  /** Markiert ein Rätsel als gelöst und speichert seine Daten. */
  solve: (id: PuzzleId, data: GameData) => void
  /** Öffnet ein gelöstes Rätsel wieder (z. B. wenn der Benutzername inzwischen vergeben ist). */
  reopen: (id: PuzzleId) => void
  /** Speichert einen Zwischenstand eines Rätsels. */
  saveDraft: (id: PuzzleId, draft: unknown) => void
  addRage: (amount?: number) => void
  countHint: () => void
  endGame: () => void
}

/** React-Kontext für den Spielstand. Wird vom `GameProvider` befüllt. */
export const GameContext = createContext<GameContextValue | null>(null)

/**
 * Zugriff auf Spielstand und Aktionen.
 *
 * @returns Der Spiel-Kontext
 */
export function useGame(): GameContextValue {
  const context = useContext(GameContext)
  if (!context) throw new Error('useGame muss innerhalb von <GameProvider> verwendet werden.')
  return context
}

/**
 * Liest den Zwischenstand eines Rätsels.
 *
 * @param game Spielstand
 * @param id Rätsel
 * @returns Der gespeicherte Zwischenstand oder `undefined`
 */
export function draftOf<T>(game: GameState | null, id: PuzzleId): T | undefined {
  return game?.drafts[id] as T | undefined
}
