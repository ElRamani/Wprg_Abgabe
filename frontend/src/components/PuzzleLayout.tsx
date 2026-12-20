import type { CSSProperties, ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { useGame } from '../game/gameContext'
import { PUZZLES, type PuzzleId } from '../game/puzzles'
import GameHud from './GameHud'
import HintButton from './HintButton'

/**
 * Gemeinsamer Rahmen aller Rätsel: Wartemarke, Zurück-Link, Überschrift,
 * Bedienungshinweis und Tipp-Knopf. Ohne laufendes Spiel geht es zum Start.
 *
 * @param props.id Welches Rätsel
 * @param props.intro Ein Satz, worum es geht
 * @param props.children Das Rätsel selbst
 */
export default function PuzzleLayout({ id, intro, children }: { id: PuzzleId; intro: ReactNode; children: ReactNode }) {
  const { game } = useGame()
  const puzzle = PUZZLES[id]

  if (!game) return <Navigate to="/" replace />

  return (
    <section className="puzzle" style={{ '--accent': puzzle.accent } as CSSProperties} aria-labelledby="puzzle-title">
      <GameHud />
      <Link to="/spiel" className="puzzle__back">
        Zurück zum Antrag
      </Link>
      <h1 id="puzzle-title">{puzzle.title}</h1>
      <p className="puzzle__intro">{intro}</p>
      <p className="controls-note slip">
        <strong>Bedienung:</strong> <span>{puzzle.controls}</span>
      </p>
      {children}
      <HintButton key={id} hints={puzzle.hints} />
    </section>
  )
}
