/** Richtung der Schlange. */
export type Direction = 'up' | 'down' | 'left' | 'right'

/** Ein Feld auf dem Spielbrett. */
export interface Point {
  x: number
  y: number
}

/** Kompletter Zustand eines Snake-Spiels. */
export interface SnakeState {
  size: number
  /** Kopf zuerst. */
  snake: Point[]
  direction: Direction
  nextDirection: Direction
  food: Point | null
  /** Buchstaben, die gefressen werden müssen, in Reihenfolge. */
  letters: string[]
  eaten: number
  over: boolean
  won: boolean
}

/** Zufallsquelle, in Tests austauschbar. */
export type Random = () => number

const STEPS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' }

/**
 * Legt das nächste Futter auf ein freies Feld.
 *
 * @param snake Felder, die die Schlange belegt
 * @param size Kantenlänge des Bretts
 * @param random Zufallsquelle
 * @returns Ein freies Feld
 */
export function placeFood(snake: Point[], size: number, random: Random = Math.random): Point {
  const free: Point[] = []
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y })
    }
  }
  return free[Math.floor(random() * free.length)]
}

/**
 * Startet ein neues Spiel: kurze Schlange in der Mitte, erster Buchstabe liegt bereit.
 *
 * @param letters Die geklauten Buchstaben
 * @param size Kantenlänge des Bretts
 * @param random Zufallsquelle
 * @returns Startzustand
 */
export function createSnakeGame(letters: string[], size = 16, random: Random = Math.random): SnakeState {
  const middle = Math.floor(size / 2)
  const snake = [
    { x: middle, y: middle },
    { x: middle - 1, y: middle },
    { x: middle - 2, y: middle },
  ]
  return {
    size,
    snake,
    direction: 'right',
    nextDirection: 'right',
    food: placeFood(snake, size, random),
    letters,
    eaten: 0,
    over: false,
    won: false,
  }
}

/**
 * Lenkt die Schlange. Direkt umdrehen ist nicht erlaubt.
 *
 * @param state Aktueller Zustand
 * @param direction Gewünschte Richtung
 * @returns Neuer Zustand
 */
export function turn(state: SnakeState, direction: Direction): SnakeState {
  if (direction === OPPOSITE[state.direction]) return state
  return { ...state, nextDirection: direction }
}

/**
 * Ein Schritt. Die Wände sind offen: wer rechts rausläuft, kommt links wieder rein.
 * Nur der eigene Körper ist tödlich.
 *
 * @param state Aktueller Zustand
 * @param random Zufallsquelle für das nächste Futter
 * @returns Neuer Zustand
 */
export function tick(state: SnakeState, random: Random = Math.random): SnakeState {
  if (state.over || state.won) return state

  const step = STEPS[state.nextDirection]
  const head = {
    x: (state.snake[0].x + step.x + state.size) % state.size,
    y: (state.snake[0].y + step.y + state.size) % state.size,
  }
  const eats = state.food !== null && head.x === state.food.x && head.y === state.food.y
  const body = eats ? state.snake : state.snake.slice(0, -1)

  if (body.some((part) => part.x === head.x && part.y === head.y)) {
    return { ...state, direction: state.nextDirection, over: true }
  }

  const snake = [head, ...body]
  if (!eats) return { ...state, snake, direction: state.nextDirection }

  const eaten = state.eaten + 1
  const won = eaten >= state.letters.length
  return {
    ...state,
    snake,
    direction: state.nextDirection,
    eaten,
    won,
    food: won ? null : placeFood(snake, state.size, random),
  }
}

/**
 * Übersetzt eine Taste in eine Richtung (Pfeiltasten und WASD).
 *
 * @param key `event.key`
 * @returns Richtung oder `null`
 */
export function directionForKey(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up'
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down'
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left'
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right'
    default:
      return null
  }
}
