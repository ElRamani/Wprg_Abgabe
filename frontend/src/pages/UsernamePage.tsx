import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { checkUsername } from '../api/endpoints'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import SnakeGame from '../puzzles/SnakeGame'
import '../puzzles/snake.css'

interface UsernameDraft {
  username: string
  stolen: boolean
}

type Step = 'enter' | 'stealing' | 'stolen' | 'snake'

const STEAL_MS = 2600

/** Rätsel „Der Affe und die Schlange“: Benutzername eingeben, verlieren, zurückfressen. */
export default function UsernamePage() {
  const { game, solve, saveDraft, addRage } = useGame()
  const draft = draftOf<UsernameDraft>(game, 'username')
  const [username, setUsername] = useState(draft?.username ?? '')
  const [step, setStep] = useState<Step>(draft?.stolen ? 'stolen' : 'enter')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = username.trim()
    if (!/^[A-Za-z0-9_]{8,12}$/.test(name)) {
      setMessage('8 bis 12 Zeichen, bitte. Erlaubt sind Buchstaben, Ziffern und der Unterstrich.')
      addRage()
      return
    }

    setBusy(true)
    try {
      const check = await checkUsername(name)
      if (!check.available) {
        setMessage(check.reason)
        addRage()
        return
      }
      setMessage('')
      setUsername(name)
      saveDraft('username', { username: name, stolen: true } satisfies UsernameDraft)
      setStep('stealing')
      timer.current = window.setTimeout(() => setStep('stolen'), STEAL_MS)
    } catch (caught) {
      setMessage(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const letters = Array.from(username)

  return (
    <PuzzleLayout id="username" intro="Such dir einen Benutzernamen aus. 8 bis 12 Zeichen, damit er auch wirklich einzigartig ist.">
      {game?.solved.includes('username') ? (
        <SolvedNote text={`Dein Benutzername ist ${game.data.username}. Der Affe ist leer ausgegangen.`} />
      ) : step === 'enter' ? (
        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            Benutzername
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value.replace(/\s/g, ''))}
              maxLength={20}
              autoComplete="username"
              spellCheck={false}
              aria-describedby="username-message"
            />
          </label>
          <p className="muted" id="username-message">
            {username.length} von 8 bis 12 Zeichen
          </p>
          {message && (
            <p className="message message--error" role="alert">
              {message}
            </p>
          )}
          <div>
            <button type="submit" className="button" disabled={busy}>
              Benutzernamen übernehmen
            </button>
          </div>
        </form>
      ) : step === 'stealing' ? (
        <div className="theft" aria-live="polite">
          <span className="theft__monkey" aria-hidden="true">
            🐒
          </span>
          <div className="theft__field">
            {letters.map((letter, index) => (
              <span
                key={index}
                className="theft__letter"
                style={{ animationDelay: `${0.35 + ((letters.length - 1 - index) / letters.length) * 1.7}s` } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </div>
          <p className="visually-hidden">Ein Affe klaut gerade deinen Benutzernamen.</p>
        </div>
      ) : step === 'stolen' ? (
        <div className="theft__news">
          <div className="theft__field" aria-label="Leeres Feld">
            &nbsp;
          </div>
          <p className="slip">Oh nein, dein Username wurde geklaut! Nutze die Snake, um ihn dir wiederzuholen.</p>
          <button type="button" className="button" onClick={() => setStep('snake')}>
            Snake starten
          </button>
        </div>
      ) : (
        <SnakeGame
          letters={letters}
          onWin={() => solve('username', { username })}
          onGameOver={() => addRage()}
        />
      )}
    </PuzzleLayout>
  )
}
