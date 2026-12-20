import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { listRuns, runFilterToQuery, type Medal, type RunFilter } from '../api/endpoints'
import { useApiData } from '../api/useApiData'
import { formatDuration, MEDAL_LABELS } from '../game/text'
import './Highscores.css'

/** Einträge pro Seite. */
export const PAGE_SIZE = 8

/**
 * Bestenliste mit Filtern (Name, Medaille, Höchstzeit, Mindest-Wutklicks,
 * höchstens Tipps), Sortierung und Seiten (`GET /api/runs`).
 *
 * @param props.filter Aktueller Filter
 * @param props.onChange Wird mit dem neuen Filter aufgerufen
 * @param props.highlightId Lauf, der hervorgehoben wird (z. B. der eigene)
 */
export default function Highscores({
  filter,
  onChange,
  highlightId,
}: {
  filter: RunFilter
  onChange: (filter: RunFilter) => void
  highlightId?: number
}) {
  const query = runFilterToQuery({ ...filter, pageSize: PAGE_SIZE })
  const { data, error, loading } = useApiData(query, (signal) => listRuns({ ...filter, pageSize: PAGE_SIZE }, signal))
  const [formKey, setFormKey] = useState(0)

  function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim()
    const number = (name: string) => (text(name) === '' ? undefined : Number(text(name)))
    const minutes = number('maxMinutes')
    onChange({
      page: 1,
      username: text('username') || undefined,
      medal: (text('medal') as Medal | '') || undefined,
      maxDuration: minutes === undefined ? undefined : Math.round(minutes * 60),
      minRage: number('minRage'),
      maxHints: number('maxHints'),
      sort: (text('sort') as RunFilter['sort']) || 'durationSeconds',
      order: text('order') === 'desc' ? 'desc' : 'asc',
    })
  }

  function reset() {
    onChange({ page: 1 })
    setFormKey(formKey + 1)
  }

  return (
    <div className="highscores">
      <form className="highscores__filter" onSubmit={applyFilter} key={formKey} aria-label="Bestenliste filtern">
        <label className="field">
          Name enthält
          <input name="username" defaultValue={filter.username ?? ''} maxLength={40} />
        </label>
        <label className="field">
          Medaille
          <select name="medal" defaultValue={filter.medal ?? ''}>
            <option value="">alle</option>
            <option value="gold">Gold</option>
            <option value="silber">Silber</option>
            <option value="bronze">Bronze</option>
          </select>
        </label>
        <label className="field">
          Höchstens Minuten
          <input
            name="maxMinutes"
            type="number"
            min={0}
            step={0.5}
            defaultValue={filter.maxDuration === undefined ? '' : filter.maxDuration / 60}
          />
        </label>
        <label className="field">
          Mindestens Wutklicks
          <input name="minRage" type="number" min={0} defaultValue={filter.minRage ?? ''} />
        </label>
        <label className="field">
          Höchstens Tipps
          <input name="maxHints" type="number" min={0} defaultValue={filter.maxHints ?? ''} />
        </label>
        <label className="field">
          Sortieren nach
          <select name="sort" defaultValue={filter.sort ?? 'durationSeconds'}>
            <option value="durationSeconds">Zeit</option>
            <option value="rageClicks">Wutklicks</option>
            <option value="hintsUsed">Tipps</option>
            <option value="createdAt">Datum</option>
          </select>
        </label>
        <label className="field">
          Reihenfolge
          <select name="order" defaultValue={filter.order ?? 'asc'}>
            <option value="asc">aufsteigend</option>
            <option value="desc">absteigend</option>
          </select>
        </label>
        <div className="highscores__buttons">
          <button type="submit" className="button">
            Filtern
          </button>
          <button type="button" className="link-button" onClick={reset}>
            Zurücksetzen
          </button>
        </div>
      </form>

      {error && <p className="message message--error">{error}</p>}
      {!data && loading && <p>Liste wird geladen …</p>}

      {data && (
        <div aria-busy={loading} className={loading ? 'is-loading' : ''}>
          <p className="muted">{data.total === 1 ? '1 Eintrag' : `${data.total} Einträge`}</p>
          {data.items.length === 0 ? (
            <p>Niemand passt zu diesem Filter. Vielleicht bist du die erste Person?</p>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Platz</th>
                    <th scope="col">Name</th>
                    <th scope="col">Zeit</th>
                    <th scope="col">Wutklicks</th>
                    <th scope="col">Tipps</th>
                    <th scope="col">Medaille</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((run) => (
                    <tr key={run.id} className={run.id === highlightId ? 'is-mine' : ''}>
                      <td>{run.rank}.</td>
                      <td>
                        <Link to={`/hall-of-fame/${run.id}`}>{run.username}</Link>
                      </td>
                      <td>{formatDuration(run.durationSeconds)}</td>
                      <td>{run.rageClicks}</td>
                      <td>{run.hintsUsed}</td>
                      <td>
                        <span className={`medal medal--${run.medal}`}>{MEDAL_LABELS[run.medal]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav className="pagination" aria-label="Seiten">
            <button
              type="button"
              className="button button--light"
              disabled={!data._links.prev}
              onClick={() => onChange({ ...filter, page: data.page - 1 })}
            >
              Zurück
            </button>
            <span>
              Seite {data.page} von {data.totalPages}
            </span>
            <button
              type="button"
              className="button button--light"
              disabled={!data._links.next}
              onClick={() => onChange({ ...filter, page: data.page + 1 })}
            >
              Weiter
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}
