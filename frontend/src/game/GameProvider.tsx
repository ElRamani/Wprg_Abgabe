import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { GameContext, type GameContextValue } from './gameContext'
import { createGame, deleteGame, loadGame, updateGame, type GameData, type GameState } from './gameStorage'
import type { PuzzleId } from './puzzles'

/**
 * Hält den Spielstand im React-State und schreibt jede Änderung sofort in
 * den `localStorage`. So landet man nach einem Neuladen am selben Stand.
 *
 * @param props.children Die App
 */
export function GameProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState<GameState | null>(() => loadGame())

  const startGame = useCallback(() => setGame(createGame()), [])

  const solve = useCallback((id: PuzzleId, data: GameData) => {
    setGame(
      updateGame((state) => ({
        ...state,
        solved: state.solved.includes(id) ? state.solved : [...state.solved, id],
        data: { ...state.data, ...data },
        drafts: { ...state.drafts, [id]: undefined },
      })),
    )
  }, [])

  const reopen = useCallback((id: PuzzleId) => {
    setGame(updateGame((state) => ({ ...state, solved: state.solved.filter((solved) => solved !== id) })))
  }, [])

  const saveDraft = useCallback((id: PuzzleId, draft: unknown) => {
    setGame(updateGame((state) => ({ ...state, drafts: { ...state.drafts, [id]: draft } })))
  }, [])

  const addRage = useCallback((amount = 1) => {
    setGame(updateGame((state) => ({ ...state, rageClicks: state.rageClicks + amount })))
  }, [])

  const countHint = useCallback(() => {
    setGame(updateGame((state) => ({ ...state, hintsUsed: state.hintsUsed + 1 })))
  }, [])

  const endGame = useCallback(() => {
    deleteGame()
    setGame(null)
  }, [])

  const value = useMemo<GameContextValue>(
    () => ({ game, startGame, solve, reopen, saveDraft, addRage, countHint, endGame }),
    [game, startGame, solve, reopen, saveDraft, addRage, countHint, endGame],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}
