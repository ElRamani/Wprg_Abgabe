import { useEffect, useState } from 'react'
import { errorMessage, isAbortError } from '../api/client'
import { validatePassword, type PasswordRuleResult } from '../api/endpoints'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { useGame } from '../game/gameContext'
import { savePassword } from '../game/gameStorage'
import '../puzzles/password.css'

/**
 * Rätsel „Die wachsenden Regeln“. Die Regeln kommen vom Server
 * (`POST /api/password-validations`). Eine neue Regel taucht erst auf, wenn
 * alle bisherigen erfüllt sind – und verschwindet danach nicht mehr.
 */
export default function PasswordPage() {
  const { game, solve } = useGame()
  const [password, setPassword] = useState('')
  const [hidden, setHidden] = useState(false)
  const [rules, setRules] = useState<PasswordRuleResult[]>([])
  const [revealed, setRevealed] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      validatePassword(password, controller.signal).then(
        (result) => {
          setError('')
          setRules(result.rules)
          const firstFailed = result.rules.findIndex((rule) => !rule.passed)
          const needed = firstFailed === -1 ? result.rules.length : firstFailed + 1
          setRevealed((current) => Math.max(current, needed))
        },
        (caught: unknown) => {
          if (!isAbortError(caught)) setError(errorMessage(caught))
        },
      )
    }, 200)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [password])

  const shown = rules.slice(0, revealed)
  const valid = rules.length > 0 && rules.every((rule) => rule.passed) && revealed >= rules.length
  const length = Array.from(password).length

  function finish() {
    savePassword(password)
    solve('password', {})
  }

  return (
    <PuzzleLayout id="password" intro="Ein sicheres Passwort, bitte. Sobald eine Regel erfüllt ist, fällt uns die nächste ein.">
      {game?.solved.includes('password') ? (
        <SolvedNote text="Dein Passwort ist gespeichert. Merk es dir gut: Nach dem Spiel kannst du es durch ein normales ersetzen." />
      ) : (
        <div className="password-game">
          <div className="password-box sheet">
            <label className="field" htmlFor="password-input">
              Neues Passwort
            </label>
            <input
              id="password-input"
              className="input password-input"
              type={hidden ? 'password' : 'text'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="password-rules"
            />
            <div className="password-meta">
              <span>{length === 1 ? '1 Zeichen' : `${length} Zeichen`}</span>
              <label>
                <input type="checkbox" checked={hidden} onChange={(event) => setHidden(event.target.checked)} /> verbergen
              </label>
            </div>
            <button type="button" className="button" disabled={!valid} onClick={finish}>
              Passwort speichern
            </button>
          </div>

          {error && <p className="message message--error">{error}</p>}

          <ol id="password-rules" className="rules" aria-live="polite">
            {[...shown].reverse().map((rule) => (
              <li key={rule.id} className={`rule ${rule.passed ? 'rule--passed' : 'rule--failed'}`}>
                <span className="rule__state">{rule.passed ? 'erfüllt' : 'fehlt'}</span>
                <span>{rule.description}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </PuzzleLayout>
  )
}
