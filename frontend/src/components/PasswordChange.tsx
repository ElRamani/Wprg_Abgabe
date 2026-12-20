import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { changePassword } from '../api/endpoints'
import { useAuth } from '../auth/authContext'

/**
 * Formular, um das Rätsel-Passwort durch ein normales zu ersetzen
 * (`PUT /api/users/me/password`). Danach gelten die neuen Zugangsdaten.
 */
export default function PasswordChange() {
  const { credentials, login } = useAuth()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!credentials) return
    if (password !== repeat) {
      setStatus({ text: 'Die beiden Passwörter sind nicht gleich.', ok: false })
      return
    }
    try {
      await changePassword(credentials, password)
      login({ username: credentials.username, password })
      setPassword('')
      setRepeat('')
      setStatus({ text: 'Passwort geändert. Ab jetzt meldest du dich mit dem neuen an.', ok: true })
    } catch (caught) {
      setStatus({ text: errorMessage(caught), ok: false })
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        Neues Passwort
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />
      </label>
      <label className="field">
        Noch einmal
        <input type="password" value={repeat} onChange={(event) => setRepeat(event.target.value)} autoComplete="new-password" required />
      </label>
      <p className="muted">Mindestens 10 Zeichen mit Buchstaben und Zahlen. Ganz ohne Rätsel.</p>
      {status && <p className={`message ${status.ok ? 'message--ok' : 'message--error'}`}>{status.text}</p>}
      <div>
        <button type="submit" className="button">
          Passwort ändern
        </button>
      </div>
    </form>
  )
}
