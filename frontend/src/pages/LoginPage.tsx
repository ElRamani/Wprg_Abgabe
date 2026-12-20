import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { errorMessage } from '../api/client'
import { getMe } from '../api/endpoints'
import { useAuth } from '../auth/authContext'

/**
 * Echter Login für alle, die das Spiel schon geschafft haben. Prüft die
 * Zugangsdaten mit `GET /api/users/me` (Basic Auth).
 */
export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = await getMe({ username: username.trim(), password })
      login({ username: user.username, password })
      navigate((location.state as { from?: string } | null)?.from ?? '/profil', { replace: true })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sheet login" aria-labelledby="login-title">
      <h1 id="login-title">Login</h1>
      <p>
        Du hast es schon einmal geschafft? Dann melde dich an. Diesmal funktioniert der Knopf wirklich. Noch keinen
        Account? <Link to="/">Viel Glück.</Link>
      </p>
      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          Benutzername
          <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
        </label>
        <label className="field">
          Passwort
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="message message--error" role="alert">
            {error}
          </p>
        )}
        <div>
          <button type="submit" className="button" disabled={busy}>
            Anmelden
          </button>
        </div>
      </form>
    </section>
  )
}
