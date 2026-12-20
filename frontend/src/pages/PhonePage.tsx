import { useState, type FormEvent } from 'react'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import RotaryDial from '../puzzles/RotaryDial'
import { isPhoneLengthOk } from '../puzzles/rotary'
import '../puzzles/phone.css'

const COUNTRY_CODES = [
  ['+49', 'Deutschland'],
  ['+43', 'Österreich'],
  ['+41', 'Schweiz'],
  ['+352', 'Luxemburg'],
  ['+423', 'Liechtenstein'],
  ['+31', 'Niederlande'],
  ['+32', 'Belgien'],
  ['+33', 'Frankreich'],
  ['+39', 'Italien'],
  ['+34', 'Spanien'],
  ['+48', 'Polen'],
  ['+90', 'Türkei'],
  ['+44', 'Vereinigtes Königreich'],
  ['+1', 'USA und Kanada'],
] as const

interface PhoneDraft {
  code: string
  digits: string
  dialing: boolean
}

/** Rätsel „Budget-Kürzungen“: Die Telefonnummer gibt es nur per Wählscheibe. */
export default function PhonePage() {
  const { game, solve, saveDraft } = useGame()
  const [draft, setDraft] = useState<PhoneDraft>(
    () => draftOf<PhoneDraft>(game, 'phone') ?? { code: '+49', digits: '', dialing: false },
  )
  const [message, setMessage] = useState('')

  function update(next: PhoneDraft) {
    setDraft(next)
    saveDraft('phone', next)
  }

  function startDialing(event?: FormEvent) {
    event?.preventDefault()
    update({ ...draft, dialing: true })
  }

  function addDigit(digit: string) {
    if (draft.digits.length >= 13) {
      setMessage('Mehr als 13 Ziffern passen nicht aufs Formular.')
      return
    }
    setMessage('')
    update({ ...draft, digits: draft.digits + digit })
  }

  function finish() {
    if (!isPhoneLengthOk(draft.digits)) {
      setMessage('Die Nummer braucht 6 bis 13 Ziffern.')
      return
    }
    solve('phone', { phone: `${draft.code} ${draft.digits}` })
  }

  return (
    <PuzzleLayout id="phone" intro="Wir brauchen noch deine Telefonnummer. Keine Sorge, wir rufen nie an.">
      {game?.solved.includes('phone') ? (
        <SolvedNote text={`Deine Nummer ${game.data.phone} ist notiert. Die Wählscheibe hat jetzt Feierabend.`} />
      ) : !draft.dialing ? (
        <form className="form" onSubmit={startDialing}>
          <div className="field-row">
            <label className="field">
              Telefonnummer
              <input inputMode="tel" placeholder="170 1234567" onFocus={() => startDialing()} readOnly />
            </label>
            <label className="field">
              Vorwahl
              <select value={draft.code} onChange={(event) => update({ ...draft, code: event.target.value })}>
                {COUNTRY_CODES.map(([code, country]) => (
                  <option key={code} value={code}>
                    {code} {country}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div>
            <button type="submit" className="button">
              Weiter
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="slip budget-note">
            Wir hatten leider einige Budget-Kürzungen, also können wir momentan für Telefonnummern nur hiermit dienen. Wir
            hoffen, Sie verstehen.
          </p>
          <div className="phone-game">
            <RotaryDial onDigit={addDigit} />
            <div className="phone-display">
              <p className="phone-number" aria-live="polite" aria-label={`Gewählt: ${draft.code} ${draft.digits}`}>
                {draft.code} {draft.digits}
              </p>
              <p className="muted">{draft.digits.length} Ziffern gewählt, 6 bis 13 sind nötig.</p>
              {message && <p className="message message--error">{message}</p>}
              <div className="actions">
                <button type="button" className="button" disabled={!isPhoneLengthOk(draft.digits)} onClick={finish}>
                  Nummer übernehmen
                </button>
                <button
                  type="button"
                  className="button button--light"
                  disabled={draft.digits.length === 0}
                  onClick={() => update({ ...draft, digits: draft.digits.slice(0, -1) })}
                >
                  Letzte Ziffer löschen
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </PuzzleLayout>
  )
}
