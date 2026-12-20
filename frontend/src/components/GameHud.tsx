import { useEffect, useRef } from 'react'
import { useGame } from '../game/gameContext'
import { elapsedSeconds } from '../game/gameStorage'
import { formatDuration } from '../game/text'
import { useNow } from './useNow'

/** So viele Klicks kurz hintereinander an fast derselben Stelle gelten als Wutklick. */
const RAGE_CLICKS = 3
const RAGE_WINDOW_MS = 800
const RAGE_RADIUS_PX = 40

/**
 * Wartemarke oben rechts: laufende Zeit und Wutklicks.
 *
 * Zählt außerdem echte „Rage-Klicks“: drei schnelle Klicks an fast derselben
 * Stelle zählen als ein Wutklick – so, wie es auch Analyse-Tools machen.
 */
export default function GameHud() {
  const { game, addRage } = useGame()
  const now = useNow()
  const clicks = useRef<{ time: number; x: number; y: number }[]>([])
  const active = game !== null

  useEffect(() => {
    if (!active) return

    function handleClick(event: MouseEvent) {
      const click = { time: event.timeStamp, x: event.clientX, y: event.clientY }
      const recent = clicks.current.filter(
        (earlier) =>
          click.time - earlier.time < RAGE_WINDOW_MS && Math.hypot(click.x - earlier.x, click.y - earlier.y) < RAGE_RADIUS_PX,
      )
      if (recent.length + 1 >= RAGE_CLICKS) {
        addRage()
        clicks.current = []
      } else {
        clicks.current = [...recent, click]
      }
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [active, addRage])

  if (!game) return null

  return (
    <div className="hud">
      <div className="ticket" aria-label="Spielstand">
        <span>
          <small>Zeit</small>
          <strong>{formatDuration(elapsedSeconds(game, now))}</strong>
        </span>
        <span>
          <small>Wutklicks</small>
          <strong>{game.rageClicks}</strong>
        </span>
        <span>
          <small>Erledigt</small>
          <strong>{game.solved.length} von 7</strong>
        </span>
      </div>
    </div>
  )
}
