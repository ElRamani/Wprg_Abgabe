import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { createRun, registerUser } from '../api/endpoints'
import { useAuth } from '../auth/authContext'
import GameHud from '../components/GameHud'
import { useGame } from '../game/gameContext'
import { elapsedSeconds, loadPassword } from '../game/gameStorage'
import { PUZZLE_IDS, PUZZLES, type PuzzleId } from '../game/puzzles'
import { CLAUSES, countCorrect, QUESTIONS } from '../game/terms'
import './TermsPage.css'

/**
 * Letzte Hürde: AGB lesen und akzeptieren. Erst danach kommt ein
 * Multiple-Choice-Test – ohne die AGB daneben. Wer durchfällt, muss zurück
 * und sie noch einmal lesen. Nach bestandenem Test wird der Account angelegt (`POST /api/users`), der Lauf gespeichert
 * (`POST /api/runs`) und die Zeit gestoppt.
 */
export default function TermsPage() {
  const { game, addRage, reopen } = useGame()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState<'read' | 'quiz'>('read')
  const [accepted, setAccepted] = useState(false)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [message, setMessage] = useState('')
  const [reopenTarget, setReopenTarget] = useState<PuzzleId | null>(null)
  const [busy, setBusy] = useState(false)
  const registered = useRef(false)
  const password = loadPassword()

  if (!game) return <Navigate to="/" replace />
  if (!password || !PUZZLE_IDS.every((id) => game.solved.includes(id))) return <Navigate to="/spiel" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!game || !password) return

    const correct = countCorrect(answers)
    if (correct < QUESTIONS.length) {
      addRage()
      setMessage(`${correct} von ${QUESTIONS.length} richtig. Zurück zu den AGB, lies sie noch einmal genau und akzeptiere sie erneut.`)
      setAccepted(false)
      setStep('read')
      window.scrollTo?.({ top: 0 })
      return
    }

    const { data } = game
    const credentials = { username: data.username ?? '', password }
    const durationSeconds = elapsedSeconds(game)
    setBusy(true)
    setMessage('')
    try {
      if (!registered.current) {
        await registerUser({
          ...credentials,
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          birthDate: data.birthDate ?? '',
          address: data.address ?? { street: '', houseNumber: '', postalCode: '', city: '' },
        })
        registered.current = true
        login(credentials)
      }
      const run = await createRun(credentials, {
        durationSeconds,
        rageClicks: game.rageClicks,
        hintsUsed: game.hintsUsed,
      })
      navigate(`/geschafft/${run.id}`, { state: { finished: true } })
    } catch (caught) {
      const field = caught instanceof ApiError ? (caught.details as { field?: string } | undefined)?.field : undefined
      const puzzle = (Object.keys(PUZZLES) as PuzzleId[]).find((id) => PUZZLES[id].fieldKeys.includes(field ?? ''))
      setReopenTarget(puzzle ?? null)
      setMessage(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <GameHud />
      <section className="sheet terms" aria-labelledby="terms-title">
        <h1 id="terms-title">Allgemeine Geschäftsbedingungen</h1>
        {step === 'read' ? (
          <>
            <p className="muted">Fast geschafft. Bitte lies die AGB und akzeptiere sie.</p>
            {message && (
              <p className="message message--error" role="alert">
                {message}
              </p>
            )}

            <div className="terms__clauses" tabIndex={0} aria-label="AGB-Text">
              {CLAUSES.map((clause) => (
                <section key={clause.title}>
                  <h2 className="terms__clause-title">{clause.title}</h2>
                  <p>{clause.text}</p>
                </section>
              ))}
            </div>

            <form
              className="terms__accept"
              onSubmit={(event) => {
                event.preventDefault()
                if (!accepted) return
                setMessage('')
                setStep('quiz')
                window.scrollTo?.({ top: 0 })
              }}
            >
              <label className="question__option">
                <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                Ich habe die AGB gelesen und akzeptiere sie.
              </label>
              <div className="actions">
                <button type="submit" className="button button--big" disabled={!accepted}>
                  AGB akzeptieren
                </button>
              </div>
            </form>
          </>
        ) : (
          <form className="terms__quiz" onSubmit={handleSubmit}>
            <p className="muted">
              Danke fürs Akzeptieren. Jetzt prüfen wir, ob du die AGB auch gelesen hast. Nachschauen geht nicht mehr – die AGB sind
              jetzt eingeklappt.
            </p>
            <h2>Verständnistest</h2>
            {QUESTIONS.map((question) => (
              <fieldset key={question.id} className="question">
                <legend>{question.question}</legend>
                {question.options.map((option, index) => (
                  <label key={option} className="question__option">
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[question.id] === index}
                      onChange={() => setAnswers({ ...answers, [question.id]: index })}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ))}

            {message && (
              <div className="message message--error" role="alert">
                <p>{message}</p>
                {reopenTarget && (
                  <Link
                    to={PUZZLES[reopenTarget].path}
                    onClick={() => {
                      reopen(reopenTarget)
                    }}
                  >
                    {PUZZLES[reopenTarget].field} neu ausfüllen
                  </Link>
                )}
              </div>
            )}

            <div className="actions">
              <button
                type="button"
                className="button button--light"
                onClick={() => {
                  setAccepted(false)
                  setMessage('')
                  setStep('read')
                }}
              >
                Zurück zu den AGB
              </button>
              <button type="submit" className="button button--big" disabled={busy || Object.keys(answers).length < QUESTIONS.length}>
                {busy ? 'Antrag wird bearbeitet …' : 'Test abgeben und Account erstellen'}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  )
}
