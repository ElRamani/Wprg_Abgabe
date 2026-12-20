import { useEffect, useState } from 'react'
import { useGame } from '../game/gameContext'

/** Nach so vielen Millisekunden ohne Erfolg wird auf den Tipp-Knopf aufmerksam gemacht. */
export const NUDGE_AFTER_MS = 2 * 60 * 1000

/**
 * Runder Tipp-Knopf unten links. Jeder Klick zeigt den nächsten Tipp.
 * Wer zwei Minuten an einem Rätsel hängt, sieht den Knopf wackeln.
 *
 * @param props.hints Tipps für das aktuelle Rätsel
 */
export default function HintButton({ hints }: { hints: string[] }) {
  const { countHint } = useGame()
  const [shown, setShown] = useState(0)
  const [open, setOpen] = useState(false)
  const [nudge, setNudge] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setNudge(true), NUDGE_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [])

  function showNextHint() {
    setNudge(false)
    if (!open) {
      setOpen(true)
      if (shown === 0) {
        setShown(1)
        countHint()
      }
      return
    }
    if (shown < hints.length) {
      setShown(shown + 1)
      countHint()
    } else {
      setOpen(false)
    }
  }

  const tip = hints[Math.max(0, shown - 1)]

  return (
    <aside className={`hint ${nudge ? 'hint--nudge' : ''}`} aria-label="Tipps">
      {open && (
        <div className="hint__bubble" role="status">
          <p>{tip}</p>
          <small>
            Tipp {shown} von {hints.length}
            {shown < hints.length ? '. Noch mal drücken für den nächsten.' : '. Mehr wissen wir auch nicht.'}
          </small>
        </div>
      )}
      {nudge && !open && (
        <div className="hint__bubble">
          <p>Hängst du fest? Hier gibt es einen Tipp.</p>
        </div>
      )}
      <button
        type="button"
        className="hint__button"
        onClick={showNextHint}
        aria-expanded={open}
        aria-label={open && shown < hints.length ? 'Nächster Tipp' : 'Tipp anzeigen'}
      >
        Tipp?
      </button>
    </aside>
  )
}
