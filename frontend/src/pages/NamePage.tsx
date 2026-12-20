import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import { titleCase } from '../game/text'
import {
  createSoup,
  findNoodle,
  MIN_LETTERS,
  nameProblem,
  piecesToName,
  SLOTS_PER_FIELD,
  SOUP_LETTERS,
  stir,
  takeNoodle,
  type Noodle,
} from '../puzzles/soup'
import '../puzzles/soup.css'

type Field = 'first' | 'last'
type Pieces = Record<Field, (string | null)[]>

interface Drag {
  noodle: Noodle
  pointerId: number
  startX: number
  startY: number
  x: number
  y: number
  moving: boolean
}

const FIELD_LABELS: Record<Field, string> = { first: 'Vorname', last: 'Nachname' }

function fieldAt(x: number, y: number): Field | null {
  for (const element of document.elementsFromPoint(x, y)) {
    const field = element instanceof HTMLElement ? element.dataset.field : undefined
    if (field === 'first' || field === 'last') return field
  }
  return null
}

/** Rätsel „Buchstabensuppe“: Vor- und Nachname aus Nudelbuchstaben legen. */
export default function NamePage() {
  const { game, solve, saveDraft, addRage } = useGame()
  const [soup, setSoup] = useState(() => createSoup())
  const [pieces, setPieces] = useState<Pieces>(() => draftOf<Pieces>(game, 'name') ?? { first: [], last: [] })
  const [active, setActive] = useState<Field>('first')
  const [picks, setPicks] = useState(0)
  const [stirring, setStirring] = useState(false)
  const [phase, setPhase] = useState<'fill' | 'pour' | 'pouring'>('fill')
  const [message, setMessage] = useState('')
  const [drag, setDrag] = useState<Drag | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => window.clearTimeout(timer))
  }, [])

  function later(action: () => void, ms: number) {
    timers.current.push(window.setTimeout(action, ms))
  }

  function updatePieces(next: Pieces) {
    setPieces(next)
    saveDraft('name', next)
    setPhase('fill')
  }

  function finish() {
    if (phase !== 'fill') return
    const problem = nameProblem(titleCase(piecesToName(pieces.first)), titleCase(piecesToName(pieces.last)))
    if (problem) {
      setMessage(problem)
      addRage()
    } else {
      setMessage('')
      setPhase('pour')
    }
  }

  function pick(noodle: Noodle, field: Field = active) {
    if (stirring || phase === 'pouring') return
    let target = field
    if (pieces[target].length >= SLOTS_PER_FIELD) {
      const other: Field = target === 'first' ? 'last' : 'first'
      if (pieces[other].length >= SLOTS_PER_FIELD) return
      target = other
    }

    const { soup: nextSoup, taken } = takeNoodle(soup, noodle.id)
    if (!taken) return
    const next = { ...pieces, [target]: [...pieces[target], taken.char] }
    if (next[target].length === SLOTS_PER_FIELD && target === 'first') setActive('last')
    else setActive(target)
    updatePieces(next)

    const count = picks + 1
    setPicks(count)
    if (count % 3 === 0) {
      setStirring(true)
      setSoup(stir(nextSoup))
      later(() => setStirring(false), 1100)
    } else {
      setSoup(nextSoup)
    }
  }

  function removePiece(field: Field, index: number) {
    if (phase === 'pouring') return
    updatePieces({ ...pieces, [field]: pieces[field].filter((_, position) => position !== index) })
    setActive(field)
  }

  function pour() {
    setPhase('pouring')
    later(() => {
      solve('name', {
        firstName: titleCase(piecesToName(pieces.first)),
        lastName: titleCase(piecesToName(pieces.last)),
      })
    }, 1800)
  }

  // Tastatur: Buchstaben tippen fischt sie aus der Suppe.
  const handleKey = useRef<(event: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    handleKey.current = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('input, select, textarea')) return
      if (phase === 'pouring') return

      const key = event.key.toLocaleUpperCase('de-DE')
      if (key.length === 1 && SOUP_LETTERS.includes(key)) {
        event.preventDefault()
        const noodle = findNoodle(soup, key)
        if (noodle) pick(noodle)
      } else if (event.key === 'ß') {
        setMessage('Ein ß schwimmt in dieser Suppe nicht. Nimm zwei S.')
      } else if (event.key === ' ' && (!target || target === document.body || target.closest('.soup-game'))) {
        event.preventDefault()
        const noodle = findNoodle(soup, null)
        if (noodle) pick(noodle)
      } else if (event.key === 'Backspace') {
        event.preventDefault()
        const field = pieces[active].length > 0 ? active : active === 'last' ? 'first' : 'last'
        if (pieces[field].length > 0) removePiece(field, pieces[field].length - 1)
      } else if (event.key === 'Enter' && (!target || target === document.body || target.closest('.soup-game .bowl'))) {
        event.preventDefault()
        finish()
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        setActive(event.key === 'ArrowUp' ? 'first' : 'last')
      }
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  function startDrag(event: PointerEvent<HTMLButtonElement>, noodle: Noodle) {
    if (stirring || phase === 'pouring') return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ noodle, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moving: false })
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const moving = drag.moving || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6
    setDrag({ ...drag, x: event.clientX, y: event.clientY, moving })
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!drag || event.pointerId !== drag.pointerId) return
    if (!drag.moving) {
      pick(drag.noodle)
    } else {
      const field = fieldAt(event.clientX, event.clientY)
      if (field) pick(drag.noodle, field)
    }
    setDrag(null)
  }

  const solvedName = game?.solved.includes('name') ? `${game.data.firstName} ${game.data.lastName}` : null

  return (
    <PuzzleLayout id="name" intro="Leg deinen Vor- und Nachnamen aus den Nudeln, jeweils mindestens 3 Buchstaben. Nach jedem dritten Buchstaben wird umgerührt.">
      {solvedName ? (
        <SolvedNote text={`${solvedName} steht jetzt im Antrag. Die Suppe war lecker.`} />
      ) : (
        <div className="soup-game">
          <div
            className={`bowl ${stirring ? 'bowl--stirring' : ''} ${phase === 'pouring' ? 'bowl--pouring' : ''}`}
            role="group"
            aria-label="Suppenschüssel. Tippe Buchstaben auf der Tastatur, um sie herauszufischen."
          >
            <div className="bowl__broth">
              {soup.map((noodle) => (
                <button
                  key={noodle.id}
                  type="button"
                  tabIndex={-1}
                  className={`noodle ${noodle.char ? '' : 'noodle--plain'} ${drag?.noodle.id === noodle.id && drag.moving ? 'noodle--lifted' : ''}`}
                  style={{ left: `${noodle.x}%`, top: `${noodle.y}%`, '--angle': `${noodle.angle}deg` } as CSSProperties}
                  aria-label={noodle.char ? `Nudel ${noodle.char}` : 'Nudel ohne Buchstabe'}
                  onPointerDown={(event) => startDrag(event, noodle)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={() => setDrag(null)}
                  onClick={(event) => {
                    if (event.detail === 0) pick(noodle)
                  }}
                >
                  {noodle.char}
                </button>
              ))}
            </div>
            <div className="spoon" aria-hidden="true">
              <svg viewBox="0 0 60 220">
                <rect x="23" y="0" width="14" height="128" rx="7" />
                <ellipse cx="30" cy="166" rx="26" ry="40" />
              </svg>
            </div>
            {phase === 'pouring' && <div className="pour-stream" aria-hidden="true" />}
          </div>

          <div className="name-fields">
            {(['first', 'last'] as Field[]).map((field) => (
              <div
                key={field}
                data-field={field}
                className={`slots ${active === field ? 'slots--active' : ''} ${phase === 'pouring' ? 'slots--wet' : ''}`}
              >
                <button type="button" className="slots__label" aria-pressed={active === field} onClick={() => setActive(field)}>
                  {FIELD_LABELS[field]}
                  <span className="muted">
                    {' '}
                    {pieces[field].length} von {SLOTS_PER_FIELD} (mind. {MIN_LETTERS})
                  </span>
                </button>
                <div className="slots__row">
                  {Array.from({ length: SLOTS_PER_FIELD }, (_, index) => {
                    if (index >= pieces[field].length) return <span key={index} className="slot" />
                    const piece = pieces[field][index]
                    return (
                      <button
                        key={index}
                        type="button"
                        className="slot slot--filled"
                        aria-label={`${piece ?? 'Nudel ohne Buchstabe'} entfernen`}
                        onClick={() => removePiece(field, index)}
                      >
                        {piece ?? <span className="noodle--mini" />}
                      </button>
                    )
                  })}
                </div>
                <p className="slots__preview hand">{titleCase(piecesToName(pieces[field])) || '\u00a0'}</p>
              </div>
            ))}

            <div aria-live="polite">
              {message && <p className="message message--error">{message}</p>}
              {phase === 'fill' && (
                <button type="button" className="button" onClick={finish}>
                  Name ist fertig
                </button>
              )}
              {phase === 'pour' && (
                <div className="slip pour-prompt">
                  <p>Fertig! Aber schnell: Kipp die Brühe hinterher, sonst trocknen die Buchstaben aus.</p>
                  <button type="button" className="button" onClick={pour}>
                    Suppe ins Feld schütten
                  </button>
                </div>
              )}
              {phase === 'pouring' && <p className="message message--ok">Blubb. Alles schön feucht.</p>}
            </div>
          </div>
        </div>
      )}

      {drag?.moving && (
        <span className={`noodle-ghost ${drag.noodle.char ? '' : 'noodle--plain'}`} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {drag.noodle.char}
        </span>
      )}
    </PuzzleLayout>
  )
}
