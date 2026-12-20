import type { CSSProperties } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import GameHud from '../components/GameHud'
import { useGame } from '../game/gameContext'
import { loadPassword, type GameData } from '../game/gameStorage'
import { PUZZLE_IDS, PUZZLES, type PuzzleId } from '../game/puzzles'
import { formatDate } from '../game/text'
import './HubPage.css'

function valueOf(id: PuzzleId, data: GameData): string {
  switch (id) {
    case 'name':
      return `${data.firstName ?? ''} ${data.lastName ?? ''}`
    case 'password':
      return '•'.repeat(Array.from(loadPassword() ?? '').length)
    case 'username':
      return data.username ?? ''
    case 'birthday':
      return data.birthDate ? formatDate(data.birthDate) : ''
    case 'phone':
      return data.phone ?? ''
    case 'email':
      return data.email ?? ''
    case 'address':
      return data.address
        ? `${data.address.street} ${data.address.houseNumber}, ${data.address.postalCode} ${data.address.city}`
        : ''
  }
}

/** Jeder Stempel sitzt ein bisschen anders schief, wie von Hand gestempelt. */
const TILTS = [-7, -3, -9, -5, -2, -8, -4]

/**
 * Seite 3: der Antrag. Zeigt alle Felder mit Status, die offenen lassen sich
 * in beliebiger Reihenfolge anklicken. Sind alle erledigt, kann man den
 * Antrag einreichen.
 */
export default function HubPage() {
  const { game, endGame } = useGame()
  const navigate = useNavigate()

  if (!game) return <Navigate to="/" replace />

  const allSolved = PUZZLE_IDS.every((id) => game.solved.includes(id))

  function giveUp() {
    if (window.confirm('Wirklich aufgeben? Dein Fortschritt wird gelöscht.')) {
      endGame()
      navigate('/')
    }
  }

  return (
    <>
      <GameHud />
      <section className="sheet hub" aria-labelledby="hub-title">
        <h1 id="hub-title">Antrag auf ein Benutzerkonto</h1>
        <p className="muted">Bitte alle Felder ausfüllen. Die Reihenfolge ist egal.</p>

        <ul className="hub__rows">
          {PUZZLE_IDS.map((id, index) => {
            const solved = game.solved.includes(id)
            return (
              <li key={id} className={`hub__row ${solved ? 'hub__row--solved' : ''}`}>
                <span className="hub__label">{PUZZLES[id].field}</span>
                {solved ? (
                  <>
                    <span className="hub__value hand">{valueOf(id, game.data)}</span>
                    <span className="stamp hub__stamp" style={{ '--tilt': `${TILTS[index]}deg` } as CSSProperties}>
                      ERLEDIGT
                    </span>
                  </>
                ) : (
                  <>
                    <span className="hub__value hub__value--empty">noch offen</span>
                    <Link className="button button--light hub__open" to={PUZZLES[id].path}>
                      Ausfüllen
                    </Link>
                  </>
                )}
              </li>
            )
          })}
        </ul>

        <div className="actions hub__actions">
          <Link
            className="button button--big"
            to="/spiel/agb"
            aria-disabled={!allSolved}
            onClick={(event) => {
              if (!allSolved) event.preventDefault()
            }}
          >
            Antrag einreichen
          </Link>
          {!allSolved && <span className="muted">Erst wenn alle sieben Felder erledigt sind.</span>}
        </div>
        <p>
          <button type="button" className="link-button muted" onClick={giveUp}>
            Aufgeben
          </button>
        </p>
      </section>
    </>
  )
}
