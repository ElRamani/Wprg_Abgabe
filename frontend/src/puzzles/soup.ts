/** Alle Buchstaben, die als Nudel in der Suppe schwimmen. */
export const SOUP_LETTERS = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ-')

/** So viele Plätze hat jedes Namensfeld höchstens. */
export const SLOTS_PER_FIELD = 12

/** So viele Buchstaben braucht jedes Namensfeld mindestens. */
export const MIN_LETTERS = 3

/** Eine Nudel in der Suppe. `char` ist `null` bei einer Nudel ohne Buchstabe. */
export interface Noodle {
  id: number
  char: string | null
  /** Position in Prozent der Schüssel (0–100). */
  x: number
  y: number
  /** Drehung in Grad. */
  angle: number
}

/** Zufallsquelle, in Tests austauschbar. */
export type Random = () => number

let nextId = 1

function placeNoodle(char: string | null, random: Random): Noodle {
  // Gleichmäßig in einem Kreis verteilen (Wurzel, sonst ballt es sich in der Mitte).
  const radius = 40 * Math.sqrt(random())
  const theta = random() * 2 * Math.PI
  return {
    id: nextId++,
    char,
    x: 50 + radius * Math.cos(theta),
    y: 50 + radius * Math.sin(theta),
    angle: Math.round(random() * 70 - 35),
  }
}

/**
 * Kocht eine frische Suppe: jeder Buchstabe dreimal, dazu Nudeln ohne Buchstaben.
 *
 * @param random Zufallsquelle
 * @returns Alle Nudeln mit Position
 */
export function createSoup(random: Random = Math.random): Noodle[] {
  const letters = SOUP_LETTERS.flatMap((char) => [char, char, char])
  const plain = Array.from({ length: 14 }, () => null)
  return [...letters, ...plain].map((char) => placeNoodle(char, random))
}

/**
 * Nimmt eine Nudel aus der Suppe. Genau dieselbe Sorte wird an einer zufälligen
 * Stelle nachgelegt, damit nie etwas ausgeht.
 *
 * @param soup Aktuelle Suppe
 * @param id ID der Nudel, die herausgenommen wird
 * @param random Zufallsquelle
 * @returns Die neue Suppe und die herausgenommene Nudel (oder `null`, wenn es die ID nicht gibt)
 */
export function takeNoodle(soup: Noodle[], id: number, random: Random = Math.random): { soup: Noodle[]; taken: Noodle | null } {
  const taken = soup.find((noodle) => noodle.id === id) ?? null
  if (!taken) return { soup, taken: null }
  return { soup: [...soup.filter((noodle) => noodle.id !== id), placeNoodle(taken.char, random)], taken }
}

/**
 * Rührt um: alle Nudeln bekommen eine neue Position.
 *
 * @param soup Aktuelle Suppe
 * @param random Zufallsquelle
 * @returns Dieselben Nudeln an neuen Stellen
 */
export function stir(soup: Noodle[], random: Random = Math.random): Noodle[] {
  return soup.map((noodle) => {
    const moved = placeNoodle(noodle.char, random)
    return { ...noodle, x: moved.x, y: moved.y, angle: moved.angle }
  })
}

/**
 * Sucht eine Nudel einer bestimmten Sorte (für die Tastatur).
 *
 * @param soup Aktuelle Suppe
 * @param char Gesuchter Buchstabe oder `null` für eine Nudel ohne Buchstabe
 * @returns Eine passende Nudel oder `undefined`
 */
export function findNoodle(soup: Noodle[], char: string | null): Noodle | undefined {
  return soup.find((noodle) => noodle.char === char)
}

/**
 * Macht aus den Teilen eines Namensfelds einen Namen. Nudeln ohne Buchstabe
 * am Rand fallen weg, in der Mitte werden sie zum Leerzeichen.
 *
 * @param pieces Inhalt des Felds (`null` = Nudel ohne Buchstabe)
 * @returns Der Name in Großbuchstaben, z. B. „ANNA LENA“
 */
export function piecesToName(pieces: (string | null)[]): string {
  return pieces
    .map((piece) => piece ?? ' ')
    .join('')
    .trim()
    .replace(/ +/g, ' ')
}

/**
 * Prüft einen fertigen Namen. Gleiche Regeln wie im Backend.
 *
 * @param firstName Vorname
 * @param lastName Nachname
 * @returns Fehlermeldung oder `null`, wenn alles passt
 */
export function nameProblem(firstName: string, lastName: string): string | null {
  const pattern = /^\p{L}+(?:[ -]\p{L}+)*$/u
  if (!pattern.test(firstName) || !pattern.test(lastName)) {
    return 'Jedes Feld braucht Buchstaben. Bindestriche und Lücken gehen nur zwischen zwei Namensteilen.'
  }
  const tooShort = [firstName, lastName].some((name) => name.replace(/[ -]/g, '').length < 3)
  if (tooShort) return 'Vor- und Nachname brauchen jeweils mindestens 3 Buchstaben.'
  return null
}
