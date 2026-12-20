import { Link, useParams } from 'react-router'
import { getRun } from '../api/endpoints'
import { useApiData } from '../api/useApiData'
import { formatDateTime, formatDuration, MEDAL_LABELS } from '../game/text'
import './RewardPage.css'

/** Ein einzelner Lauf aus der Hall of Fame (`GET /api/runs/:id`). */
export default function RunDetailPage() {
  const id = Number(useParams().runId)
  const valid = Number.isInteger(id) && id > 0
  const { data: run, error } = useApiData(valid ? `run-${id}` : null, (signal) => getRun(id, signal))

  return (
    <section className="sheet" aria-labelledby="run-title">
      <Link to="/hall-of-fame">Zurück zur Hall of Fame</Link>
      {!valid && <p className="message message--error">Diese Nummer gibt es nicht.</p>}
      {error && <p className="message message--error">{error}</p>}
      {run && (
        <>
          <h1 id="run-title">{run.username}</h1>
          <p className="muted">Fertig am {formatDateTime(run.createdAt)}</p>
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
          {run.comment ? <p className="hand reward__comment">„{run.comment}“</p> : <p className="muted">Kein Spruch. Zu erschöpft.</p>}
          <p>
            <Link to={`/hall-of-fame?username=${encodeURIComponent(run.username)}`}>Alle Läufe von {run.username}</Link>
          </p>
        </>
      )}
    </section>
  )
}
