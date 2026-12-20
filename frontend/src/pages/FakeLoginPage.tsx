import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import GameHud from '../components/GameHud'
import { useGame } from '../game/gameContext'

/**
 * Seite 2: ein ganz normales Anmeldefenster. „Anmelden“ tut absichtlich
 * nichts (zählt aber als Wutklick). Weiter geht es nur mit „Account erstellen“.
 */
export default function FakeLoginPage() {
  const { game, addRage } = useGame()

  if (!game) return <Navigate to="/" replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    addRage()
  }

  return (
    <>
      <GameHud />
      <section className="sheet fake-login" aria-labelledby="fake-login-title">
        <h1 id="fake-login-title">Anmelden</h1>
        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            Benutzername
            <input name="username" autoComplete="off" />
          </label>
          <label className="field">
            Passwort
            <input name="password" type="password" autoComplete="off" />
          </label>
          <div className="actions">
            <button type="submit" className="button">
              Anmelden
            </button>
            <Link className="button button--light" to="/spiel">
              Account erstellen
            </Link>
          </div>
        </form>
      </section>
    </>
  )
}
