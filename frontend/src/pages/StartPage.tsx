import { Link, useNavigate } from 'react-router'
import { useGame } from '../game/gameContext'
import { PUZZLE_IDS, PUZZLES } from '../game/puzzles'
import './StartPage.css'

/** Seite 1: erklärt die Challenge, startet das Spiel oder setzt es fort. */
export default function StartPage() {
  const { game, startGame, endGame } = useGame()
  const navigate = useNavigate()

  function start() {
    startGame()
    navigate('/spiel/login')
  }

  function restart() {
    endGame()
    start()
  }

  return (
    <div className="start">
      <div className="start__text">
        <h1 className="start__title">Erstell doch einfach einen Account.</h1>
        <p className="start__lead">
          Sieben Felder, ein Formular. Was soll da schon schiefgehen? Wir stoppen die Zeit, zählen jeden Wutklick und
          wer es bis zum Ende schafft, kommt in die Hall of Fame.
        </p>

        {game ? (
          <div className="actions">
            <Link className="button button--big" to="/spiel">
              Weiterspielen
            </Link>
            <button type="button" className="link-button" onClick={restart}>
              Von vorn anfangen
            </button>
          </div>
        ) : (
          <div className="actions">
            <button type="button" className="button button--big" onClick={start}>
              Start
            </button>
          </div>
        )}

        <p className="muted start__note">
          Du kannst ruhig ausgedachte Daten verwenden. Nur deine Stadt sollte es wirklich geben.
        </p>
        <p className="start__note">
          Schon mal gespielt? <Link to="/login">Melde dich an</Link>, um deine Zeit und dein Profil zu sehen.
        </p>
      </div>

      <figure className="start__form sheet" aria-label="Vorschau des Formulars">
        <p className="start__form-title">Antrag auf ein Benutzerkonto</p>
        <ul>
          {PUZZLE_IDS.map((id) => (
            <li key={id}>
              <span>{PUZZLES[id].field}</span>
            </li>
          ))}
        </ul>
        <span className="stamp stamp--red start__stamp">UNVOLLSTÄNDIG</span>
      </figure>
    </div>
  )
}
