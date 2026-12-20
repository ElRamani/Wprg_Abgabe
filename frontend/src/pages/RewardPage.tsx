import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { errorMessage } from '../api/client'
import { getRun, updateRunComment, type RunFilter } from '../api/endpoints'
import { useApiData } from '../api/useApiData'
import { useAuth } from '../auth/authContext'
import Highscores from '../components/Highscores'
import PasswordChange from '../components/PasswordChange'
import { useGame } from '../game/gameContext'
import { formatDuration, MEDAL_LABELS } from '../game/text'
import './RewardPage.css'

/**
 * Seite 11: Erfolg. Gestoppte Zeit, Platz, Medaille, ein normales Passwort
 * setzen, ein Spruch für die Hall of Fame und die Bestenliste.
 */
export default function RewardPage() {
  const id = Number(useParams().runId)
  const finished = (useLocation().state as { finished?: boolean } | null)?.finished === true
  const { endGame } = useGame()
  const { credentials } = useAuth()
  const { data: run, error, reload } = useApiData(Number.isInteger(id) ? `run-${id}` : null, (signal) => getRun(id, signal))
  const [comment, setComment] = useState<string | null>(null)
  const [commentStatus, setCommentStatus] = useState('')
  const [filter, setFilter] = useState<RunFilter>({ page: 1 })

  // Ziel erreicht: Spielstand aus dem localStorage löschen.
  useEffect(() => {
    if (finished) endGame()
  }, [finished, endGame])

  if (error) return <p className="message message--error">{error}</p>
  if (!run) return <p>Bescheid wird gedruckt …</p>

  const isOwner = credentials?.username.toLowerCase() === run.username.toLowerCase()

  async function saveComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!credentials || comment === null || !run) return
    try {
      await updateRunComment(credentials, run.id, comment)
      setCommentStatus('Gespeichert.')
      reload()
    } catch (caught) {
      setCommentStatus(errorMessage(caught))
    }
  }

  return (
    <div className="reward">
      <section className="sheet reward__notice" aria-labelledby="reward-title">
        <span className="stamp stamp--thump reward__stamp">GENEHMIGT</span>
        <h1 id="reward-title">Geschafft!</h1>
        <p>
          Dein Antrag auf ein Benutzerkonto wurde genehmigt, <strong>{run.username}</strong>. Herzlichen Glückwunsch zu
          deinem neuen Account.
        </p>
        <dl className="reward__stats">
          <div className="reward__time">
            <dt>Gebraucht</dt>
            <dd>{formatDuration(run.durationSeconds)}</dd>
          </div>
          <div>
            <dt>Platz</dt>
            <dd>{run.rank}</dd>
          </div>
          <div>
            <dt>Wutklicks</dt>
            <dd>{run.rageClicks}</dd>
          </div>
          <div>
            <dt>Tipps</dt>
            <dd>{run.hintsUsed}</dd>
          </div>
          <div>
            <dt>Medaille</dt>
            <dd>
              <span className={`medal medal--${run.medal}`}>{MEDAL_LABELS[run.medal]}</span>
            </dd>
          </div>
        </dl>
        {run.comment && <p className="hand reward__comment">„{run.comment}“</p>}
      </section>

      {isOwner && (
        <div className="reward__extras">
          <section className="sheet">
            <h2>Jetzt ein normales Passwort</h2>
            <p>
              Die Regeln für dein Rätsel-Passwort kennt jetzt jede Person, die das Spiel gespielt hat. Ersetz es lieber
              durch ein Passwort, das nur du kennst.
            </p>
            <PasswordChange />
          </section>

          <section className="sheet">
            <h2>Dein Spruch für die Hall of Fame</h2>
            <form className="form" onSubmit={saveComment}>
              <label className="field">
                Spruch (höchstens 140 Zeichen)
                <input
                  value={comment ?? run.comment}
                  maxLength={140}
                  placeholder="Nie wieder."
                  onChange={(event) => {
                    setComment(event.target.value)
                    setCommentStatus('')
                  }}
                />
              </label>
              {commentStatus && <p role="status">{commentStatus}</p>}
              <div>
                <button type="submit" className="button" disabled={comment === null}>
                  Spruch speichern
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <section aria-labelledby="highscores-title">
        <h2 id="highscores-title">Bestenliste</h2>
        <Highscores filter={filter} onChange={setFilter} highlightId={run.id} />
      </section>

      <p className="actions">
        <Link className="button button--light" to="/profil">
          Zu meinem Profil
        </Link>
        <Link to="/">Noch mal spielen</Link>
      </p>
    </div>
  )
}
