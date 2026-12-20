import { useState } from 'react'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import { formatDate } from '../game/text'
import {
  addMonths,
  ageComment,
  ageOn,
  daysInMonth,
  describeStep,
  firstWeekday,
  isMonthPlausible,
  MAX_AGE,
  MIN_AGE,
  monthName,
  monthsBetween,
  STEP_OPTIONS,
  toIsoDate,
  type YearMonth,
} from '../puzzles/calendar'
import TearOffCalendar from '../puzzles/TearOffCalendar'
import '../puzzles/calendar.css'

interface BirthdayDraft {
  month: YearMonth
  step: 'month' | 'day'
}

function wobble(seed: number): number {
  return ((seed * 7919) % 9) - 4
}

/** Rätsel „Der Abreißkalender“: Geburtsdatum Blatt für Blatt rückwärts suchen. */
export default function BirthdayPage() {
  const { game, solve, saveDraft, addRage } = useGame()
  const today = new Date()
  const current: YearMonth = { year: today.getFullYear(), month: today.getMonth() + 1 }
  const oldest = addMonths(current, -(MAX_AGE + 1) * 12)

  const [draft, setDraft] = useState<BirthdayDraft>(() => draftOf<BirthdayDraft>(game, 'birthday') ?? { month: current, step: 'month' })
  const [step, setStep] = useState(1)
  const [day, setDay] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  function update(next: BirthdayDraft) {
    setDraft(next)
    saveDraft('birthday', next)
  }

  function moveBy(delta: number) {
    let next = addMonths(draft.month, delta)
    if (monthsBetween(next, current) < 0) next = current
    if (monthsBetween(oldest, next) < 0) next = oldest
    setMessage('')
    update({ ...draft, month: next })
  }

  function confirmMonth() {
    if (!isMonthPlausible(draft.month, today)) {
      addRage()
      setMessage(`Mit ${monthName(draft.month.month)} ${draft.month.year} wärst du jünger als ${MIN_AGE} oder älter als ${MAX_AGE}. Glauben wir nicht.`)
      return
    }
    setMessage('')
    setDay(null)
    update({ ...draft, step: 'day' })
  }

  const age = day === null ? null : ageOn(draft.month, day, today)
  const ageOk = age !== null && age >= MIN_AGE && age <= MAX_AGE
  const stepIndex = Math.max(0, STEP_OPTIONS.findIndex((option) => option >= step))

  return (
    <PuzzleLayout id="birthday" intro="Wann hast du Geburtstag? Unser Kalender fängt heute an. Reiß einfach die Blätter ab, bis du da bist.">
      {game?.solved.includes('birthday') && game.data.birthDate ? (
        <SolvedNote text={`Geburtstag am ${formatDate(game.data.birthDate)}. Wir schicken trotzdem keine Karte.`} />
      ) : draft.step === 'month' ? (
        <div className="birthday-game">
          <div>
            <TearOffCalendar
              value={draft.month}
              onTear={() => moveBy(-step)}
              onGlue={() => moveBy(step)}
              canTear={monthsBetween(oldest, draft.month) > 0}
              canGlue={monthsBetween(draft.month, current) > 0}
            />
            <div className="month-confirm">
              <button type="button" className="button" onClick={confirmMonth}>
                Das ist mein Monat
              </button>
            </div>
            {message && (
              <p className="message message--error" role="alert">
                {message}
              </p>
            )}
          </div>

          <div className="calendar-controls">
            <div className="step-slider">
              <input
                type="range"
                min={0}
                max={STEP_OPTIONS.length - 1}
                step={1}
                value={stepIndex}
                onChange={(event) => setStep(STEP_OPTIONS[Number(event.target.value)])}
                aria-label="Abstand pro abgerissenem Blatt"
                aria-valuetext={describeStep(step)}
              />
              <ol aria-hidden="true">
                {STEP_OPTIONS.map((option) => (
                  <li key={option} className={option === step ? 'is-current' : ''}>
                    {describeStep(option)}
                  </li>
                ))}
              </ol>
            </div>

            <div className="calendar-buttons">
              <label className="field">
                Monate pro Blatt
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={step}
                  onChange={(event) => setStep(Math.min(120, Math.max(1, Math.round(Number(event.target.value)) || 1)))}
                />
              </label>
              <p className="muted">Jedes Blatt springt {describeStep(step)} zurück.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="day-picker sheet">
          <h2>
            {monthName(draft.month.month)} {draft.month.year}
          </h2>
          <p>Und an welchem Tag?</p>
          <div className="day-grid">
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((weekday) => (
              <span key={weekday} className="day-grid__weekday">
                {weekday}
              </span>
            ))}
            {Array.from({ length: firstWeekday(draft.month) }, (_, index) => (
              <span key={`blank-${index}`} />
            ))}
            {Array.from({ length: daysInMonth(draft.month) }, (_, index) => {
              const value = index + 1
              const crossed = day !== null && value < day
              const chosen = value === day
              const w = wobble(value)
              return (
                <button
                  key={value}
                  type="button"
                  className="day"
                  aria-pressed={chosen}
                  aria-label={`${value}. ${monthName(draft.month.month)}`}
                  onClick={() => setDay(value)}
                >
                  {value}
                  {crossed && (
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                      <path className="day__mark" d={`M 7 ${8 + w / 2} Q 20 ${20 + w} 33 ${32 - w / 2}`} />
                      <path className="day__mark" d={`M 33 ${7 - w / 3} Q ${19 + w} 21 8 ${33 + w / 3}`} />
                    </svg>
                  )}
                  {chosen && (
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                      <path className="day__mark" d="M 8 24 C 3 8, 34 1, 38 17 C 42 33, 12 41, 5 26 C 2 17, 14 7, 27 8" />
                      <path className="day__mark" d="M -14 -14 L 2 2 M 2 2 L -5 1 M 2 2 L 1 -5" />
                      <path className="day__mark" d="M 56 54 L 40 39 M 40 39 L 47 40 M 40 39 L 41 46" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>

          {day !== null && age !== null && (
            <div className="age-verdict" aria-live="polite">
              <p className="age-verdict__line">Hmmm, du bist also {age} Jahre alt.</p>
              <p>{ageOk ? ageComment(age) : `Das glauben wir nicht. Erlaubt sind ${MIN_AGE} bis ${MAX_AGE} Jahre.`}</p>
            </div>
          )}

          <div className="actions">
            <button
              type="button"
              className="button"
              disabled={!ageOk || day === null}
              onClick={() => day !== null && solve('birthday', { birthDate: toIsoDate(draft.month, day) })}
            >
              Stimmt, das ist mein Geburtstag
            </button>
            <button type="button" className="button button--light" onClick={() => update({ ...draft, step: 'month' })}>
              Anderen Monat wählen
            </button>
          </div>
        </div>
      )}
    </PuzzleLayout>
  )
}
