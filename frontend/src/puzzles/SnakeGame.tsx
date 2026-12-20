import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createSnakeGame, directionForKey, tick, turn, type Direction, type SnakeState } from './snake'
import './snake.css'

const CELL = 26
const SPEED_MS = 170

const COLORS = {
  board: '#eaf7ef',
  checker: '#dff2e6',
  snake: '#23306b',
  eye: '#ffffff',
  food: '#d23a6b',
  foodText: '#ffffff',
}

function draw(canvas: HTMLCanvasElement, state: SnakeState) {
  const context = canvas.getContext('2d')
  if (!context) return
  const pixels = state.size * CELL
  const ratio = window.devicePixelRatio || 1
  if (canvas.width !== pixels * ratio) {
    canvas.width = pixels * ratio
    canvas.height = pixels * ratio
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  context.fillStyle = COLORS.board
  context.fillRect(0, 0, pixels, pixels)
  context.fillStyle = COLORS.checker
  for (let y = 0; y < state.size; y += 1) {
    for (let x = (y % 2); x < state.size; x += 2) context.fillRect(x * CELL, y * CELL, CELL, CELL)
  }

  if (state.food) {
    const cx = state.food.x * CELL + CELL / 2
    const cy = state.food.y * CELL + CELL / 2
    context.fillStyle = COLORS.food
    context.beginPath()
    context.arc(cx, cy, CELL * 0.48, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = COLORS.foodText
    context.font = `${CELL * 0.72}px "Bagel Fat One", sans-serif`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(state.letters[state.eaten], cx, cy + 1)
  }

  state.snake.forEach((part, index) => {
    const inset = index === 0 ? 1 : 3
    context.fillStyle = COLORS.snake
    context.beginPath()
    context.roundRect(part.x * CELL + inset, part.y * CELL + inset, CELL - inset * 2, CELL - inset * 2, index === 0 ? 9 : 6)
    context.fill()
  })

  const head = state.snake[0]
  const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.direction]
  const side = [look[1], look[0]]
  context.fillStyle = COLORS.eye
  for (const sign of [-1, 1]) {
    context.beginPath()
    context.arc(
      head.x * CELL + CELL / 2 + look[0] * 5 + side[0] * sign * 5,
      head.y * CELL + CELL / 2 + look[1] * 5 + side[1] * sign * 5,
      3,
      0,
      Math.PI * 2,
    )
    context.fill()
  }
}

/**
 * Snake-Minispiel: Die Schlange frisst die geklauten Buchstaben in der
 * richtigen Reihenfolge zurück. Wände sind offen, nur der eigene Körper ist
 * tödlich. Bei Game Over geht es mit demselben Namen von vorn los.
 *
 * @param props.letters Buchstaben des Benutzernamens
 * @param props.onWin Alle Buchstaben gefressen
 * @param props.onGameOver In den eigenen Schwanz gebissen
 */
export default function SnakeGame({ letters, onWin, onGameOver }: { letters: string[]; onWin: () => void; onGameOver: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState(() => createSnakeGame(letters))
  const [running, setRunning] = useState(false)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const callbacks = useRef({ onWin, onGameOver })

  useEffect(() => {
    callbacks.current = { onWin, onGameOver }
  })

  useEffect(() => {
    if (canvas.current) draw(canvas.current, state)
  }, [state])

  useEffect(() => {
    if (!running || state.over || state.won) return
    const timer = window.setInterval(() => setState((current) => tick(current)), SPEED_MS)
    return () => window.clearInterval(timer)
  }, [running, state.over, state.won])

  useEffect(() => {
    if (state.won) callbacks.current.onWin()
    if (state.over) callbacks.current.onGameOver()
  }, [state.won, state.over])

  function steer(direction: Direction) {
    if (state.over || state.won) return
    setRunning(true)
    setState((current) => turn(current, direction))
  }

  function restart() {
    setState(createSnakeGame(letters))
    setRunning(true)
  }

  const steerRef = useRef(steer)
  useEffect(() => {
    steerRef.current = steer
  })

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const direction = directionForKey(event.key)
      if (direction) {
        event.preventDefault()
        steerRef.current(direction)
      } else if (event.key === ' ' && !(event.target instanceof Element && event.target.closest('button, a, input'))) {
        event.preventDefault()
        setRunning((current) => !current)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  function startSwipe(event: PointerEvent<HTMLCanvasElement>) {
    swipe.current = { x: event.clientX, y: event.clientY }
  }

  function endSwipe(event: PointerEvent<HTMLCanvasElement>) {
    if (!swipe.current) return
    const dx = event.clientX - swipe.current.x
    const dy = event.clientY - swipe.current.y
    swipe.current = null
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
      if (!running) setRunning(true)
      return
    }
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
  }

  return (
    <div className="snake">
      <p className="snake__name" aria-live="polite">
        <span className="visually-hidden">Zurückgeholt: </span>
        {letters.map((letter, index) => (
          <span key={index} className={index < state.eaten ? 'snake__letter snake__letter--back' : 'snake__letter'}>
            {index < state.eaten ? letter : '_'}
          </span>
        ))}
      </p>

      <div className="snake__board">
        <canvas
          ref={canvas}
          className="snake__canvas"
          style={{ width: state.size * CELL, maxWidth: '100%' }}
          onPointerDown={startSwipe}
          onPointerUp={endSwipe}
          role="img"
          aria-label={`Snake-Spielfeld. ${state.eaten} von ${letters.length} Buchstaben zurückgeholt.`}
        />
        {!running && !state.over && !state.won && (
          <div className="snake__overlay">
            <p>{state.eaten === 0 ? 'Bereit? Drück eine Pfeiltaste.' : 'Pause.'}</p>
            <button type="button" className="button" onClick={() => setRunning(true)}>
              {state.eaten === 0 ? 'Start' : 'Weiter'}
            </button>
          </div>
        )}
        {state.over && (
          <div className="snake__overlay">
            <p>Autsch, in den eigenen Schwanz gebissen. Der Affe hat die Buchstaben wieder.</p>
            <button type="button" className="button" onClick={restart}>
              Nochmal
            </button>
          </div>
        )}
      </div>

      <div className="snake__pad" aria-label="Steuerung">
        <button type="button" className="button button--light" aria-label="Hoch" onClick={() => steer('up')}>
          ▲
        </button>
        <button type="button" className="button button--light" aria-label="Links" onClick={() => steer('left')}>
          ◀
        </button>
        <button type="button" className="button button--light" aria-label="Runter" onClick={() => steer('down')}>
          ▼
        </button>
        <button type="button" className="button button--light" aria-label="Rechts" onClick={() => steer('right')}>
          ▶
        </button>
      </div>
    </div>
  )
}
