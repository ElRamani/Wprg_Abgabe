import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../api/client'
import { deleteMe, deleteRun, getMe, listRuns, updateMe, updateRunComment, type Run, type User } from '../api/endpoints'
import { useApiData } from '../api/useApiData'
import { useAuth } from '../auth/authContext'
import PasswordChange from '../components/PasswordChange'
import { cleanInput, formatDate, formatDateTime, formatDuration, MEDAL_LABELS } from '../game/text'
import './ProfilePage.css'

/**
 * Formular für die eigenen Daten (`PATCH /api/users/me`). Ohne Rätsel.
 *
 * @param props.user Aktuelles Profil
 * @param props.onSaved Wird nach dem Speichern aufgerufen
 */
function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const { credentials } = useAuth()
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!credentials) return
    const form = new FormData(event.currentTarget)
    const text = (name: string) => cleanInput(String(form.get(name) ?? '')).trim()
    try {
      await updateMe(credentials, {
        email: text('email'),
        phone: text('phone'),
        address: { street: text('street'), houseNumber: text('houseNumber'), postalCode: text('postalCode'), city: text('city') },
      })
      setStatus({ text: 'Gespeichert. Ganz ohne Suppe und Globus.', ok: true })
      onSaved()
    } catch (caught) {
      setStatus({ text: errorMessage(caught), ok: false })
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        E-Mail-Adresse
        <input name="email" type="email" defaultValue={user.email} required />
      </label>
      <label className="field">
        Telefonnummer
        <input name="phone" defaultValue={user.phone} required />
      </label>
      <div className="field-row">
        <label className="field">
          Straße
          <input name="street" defaultValue={user.address.street} required />
        </label>
        <label className="field">
          Hausnummer
          <input name="houseNumber" defaultValue={user.address.houseNumber} required />
        </label>
      </div>
      <div className="field-row field-row--reverse">
        <label className="field">
          Postleitzahl
          <input name="postalCode" defaultValue={user.address.postalCode} required />
        </label>
        <label className="field">
          Stadt
          <input name="city" defaultValue={user.address.city} required />
        </label>
      </div>
      {status && <p className={`message ${status.ok ? 'message--ok' : 'message--error'}`}>{status.text}</p>}
      <div>
        <button type="submit" className="button">
          Speichern
        </button>
      </div>
    </form>
  )
}

/**
 * Ein eigener Lauf: Spruch ändern (`PATCH /api/runs/:id`) oder löschen (`DELETE /api/runs/:id`).
 *
 * @param props.run Der Lauf
 * @param props.onChanged Wird nach Änderung oder Löschen aufgerufen
 */
function OwnRun({ run, onChanged }: { run: Run; onChanged: () => void }) {
  const { credentials } = useAuth()
  const [comment, setComment] = useState(run.comment)
  const [status, setStatus] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!credentials) return
    try {
      await updateRunComment(credentials, run.id, comment)
      setStatus('Gespeichert.')
      onChanged()
    } catch (caught) {
      setStatus(errorMessage(caught))
    }
  }

  async function remove() {
    if (!credentials || !window.confirm('Diesen Lauf wirklich aus der Hall of Fame löschen?')) return
    try {
      await deleteRun(credentials, run.id)
      onChanged()
    } catch (caught) {
      setStatus(errorMessage(caught))
    }
  }

  return (
    <li className="own-run">
      <p>
        <Link to={`/hall-of-fame/${run.id}`}>
          Platz {run.rank}, {formatDuration(run.durationSeconds)}
        </Link>{' '}
        <span className={`medal medal--${run.medal}`}>{MEDAL_LABELS[run.medal]}</span>{' '}
        <span className="muted">{formatDateTime(run.createdAt)}</span>
      </p>
      <form className="own-run__form" onSubmit={save}>
        <label className="field">
          Spruch
          <input value={comment} maxLength={140} onChange={(event) => setComment(event.target.value)} />
        </label>
        <button type="submit" className="button button--light">
          Speichern
        </button>
        <button type="button" className="button button--danger" onClick={remove}>
          Löschen
        </button>
      </form>
      {status && <p role="status">{status}</p>}
    </li>
  )
}

/**
 * Profil des angemeldeten Nutzers: eigene Daten ändern, Passwort ändern,
 * eigene Läufe verwalten, abmelden und den Account löschen.
 */
export default function ProfilePage() {
  const { credentials, logout } = useAuth()
  const navigate = useNavigate()
  const user = useApiData(credentials ? `me-${credentials.username}` : null, (signal) => getMe(credentials!, signal))
  const runs = useApiData(user.data ? `runs-${user.data.username}` : null, (signal) =>
    listRuns({ username: user.data!.username, pageSize: 50, sort: 'createdAt', order: 'desc' }, signal),
  )
  const [deleteError, setDeleteError] = useState('')

  async function deleteAccount() {
    if (!credentials) return
    if (!window.confirm('Account wirklich löschen? Alle deine Läufe verschwinden aus der Hall of Fame. Das lässt sich nicht rückgängig machen.')) {
      return
    }
    try {
      await deleteMe(credentials)
      logout()
      navigate('/', { replace: true })
    } catch (caught) {
      setDeleteError(errorMessage(caught))
    }
  }

  function signOut() {
    logout()
    navigate('/')
  }

  if (user.error) {
    return (
      <section className="sheet">
        <p className="message message--error">{user.error}</p>
        <button type="button" className="button" onClick={signOut}>
          Abmelden
        </button>
      </section>
    )
  }
  if (!user.data) return <p>Profil wird geladen …</p>

  const me = user.data
  const ownRuns = runs.data?.items.filter((run) => run.userId === me.id) ?? []

  return (
    <div className="profile">
      <section className="sheet" aria-labelledby="profile-title">
        <h1 id="profile-title">
          {me.firstName} {me.lastName}
        </h1>
        <p className="muted">
          @{me.username}, geboren am {formatDate(me.birthDate)}, dabei seit {formatDateTime(me.createdAt)}
        </p>
        <div className="profile__columns">
          <div>
            <h2>Deine Daten</h2>
            <ProfileForm user={me} onSaved={user.reload} />
          </div>
          <div>
            <h2>Passwort ändern</h2>
            <PasswordChange />
          </div>
        </div>
      </section>

      <section className="sheet" aria-labelledby="runs-title">
        <h2 id="runs-title">Deine Läufe</h2>
        {runs.error && <p className="message message--error">{runs.error}</p>}
        {ownRuns.length === 0 ? (
          <p>
            Noch keine Läufe. <Link to="/">Noch mal leiden?</Link>
          </p>
        ) : (
          <ul className="own-runs">
            {ownRuns.map((run) => (
              <OwnRun key={`${run.id}-${run.comment}`} run={run} onChanged={runs.reload} />
            ))}
          </ul>
        )}
      </section>

      <div className="actions">
        <button type="button" className="button button--light" onClick={signOut}>
          Abmelden
        </button>
        <button type="button" className="button button--danger" onClick={deleteAccount}>
          Account löschen
        </button>
      </div>
      {deleteError && <p className="message message--error">{deleteError}</p>}
    </div>
  )
}
