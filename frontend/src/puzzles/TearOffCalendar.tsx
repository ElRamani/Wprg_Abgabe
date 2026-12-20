import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { daysInMonth, firstWeekday, monthName, type YearMonth } from './calendar'
import './calendar.css'

const TEAR_DISTANCE = 70

/**
 * Ein Kalenderblatt mit Monat und Tagen, wie bei einem Abreißkalender.
 *
 * @param props.value Angezeigter Monat
 * @param props.className Zusätzliche CSS-Klasse
 */
export function CalendarSheet({ value, className = '' }: { value: YearMonth; className?: string }) {
  const blanks = firstWeekday(value)
  return (
    <div className={`calendar-sheet ${className}`}>
      <div className="calendar-sheet__rings" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      <p className="calendar-sheet__month">{monthName(value.month)}</p>
      <p className="calendar-sheet__year">{value.year}</p>
      <div className="calendar-sheet__days" aria-hidden="true">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((day) => (
          <span key={day} className="calendar-sheet__weekday">
            {day}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: daysInMonth(value) }, (_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * Abreißkalender: Blatt nach unten ziehen reißt es ab (ein Schritt zurück in
 * der Zeit). Tastatur: Pfeil runter reißt ab, Pfeil hoch klebt zurück.
 *
 * @param props.value Aktueller Monat
 * @param props.onTear Blatt wurde abgerissen
 * @param props.onGlue Blatt soll zurückgeklebt werden
 * @param props.canTear Ob noch weiter abgerissen werden darf
 * @param props.canGlue Ob zurückgeklebt werden darf
 */
export default function TearOffCalendar({
  value,
  onTear,
  onGlue,
  canTear,
  canGlue,
}: {
  value: YearMonth
  onTear: () => void
  onGlue: () => void
  canTear: boolean
  canGlue: boolean
}) {
  const [pull, setPull] = useState<{ pointerId: number; startY: number; offset: number } | null>(null)
  const [fallen, setFallen] = useState<{ key: number; value: YearMonth }[]>([])
  const counter = useRef(0)

  function tear() {
    if (!canTear) return
    counter.current += 1
    const key = counter.current
    setFallen((sheets) => [...sheets.slice(-2), { key, value }])
    onTear()
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setPull({ pointerId: event.pointerId, startY: event.clientY, offset: 0 })
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pull || pull.pointerId !== event.pointerId) return
    setPull({ ...pull, offset: Math.max(0, Math.min(140, event.clientY - pull.startY)) })
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!pull || pull.pointerId !== event.pointerId) return
    if (pull.offset >= TEAR_DISTANCE) tear()
    setPull(null)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      tear()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (canGlue) onGlue()
    }
  }

  const offset = pull?.offset ?? 0

  return (
    <div className="tear-off-wrap">
    <div
      className="tear-off"
      tabIndex={0}
      role="group"
      aria-label={`Abreißkalender, ${monthName(value.month)} ${value.year}. Pfeil runter reißt ab, Pfeil hoch klebt zurück.`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setPull(null)}
      onKeyDown={handleKeyDown}
    >
      <CalendarSheet value={value} className="calendar-sheet--under" />
      <div
        className="tear-off__top"
        style={{ transform: `translateY(${offset * 0.35}px) rotate(${offset * 0.04}deg)`, transition: pull ? 'none' : 'transform 0.2s' }}
      >
        <CalendarSheet value={value} />
        {offset > 20 && <p className="tear-off__pull">{offset >= TEAR_DISTANCE ? 'Loslassen!' : 'Weiter ziehen …'}</p>}
      </div>
      {fallen.map((sheet) => (
        <CalendarSheet key={sheet.key} value={sheet.value} className="calendar-sheet--falling" />
      ))}
    </div>
      <div className="actions tear-off__buttons">
        <button type="button" className="button button--light" onClick={tear} disabled={!canTear}>
          Blatt abreißen
        </button>
        <button type="button" className="button button--light" onClick={onGlue} disabled={!canGlue}>
          Zurückkleben
        </button>
      </div>
    </div>
  )
}
