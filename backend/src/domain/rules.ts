/** Mögliche Medaillen für einen Lauf. */
export const MEDALS = ['gold', 'silber', 'bronze'] as const

/** Eine Medaille. */
export type Medal = (typeof MEDALS)[number]

/**
 * Vergibt eine Medaille anhand der benötigten Zeit.
 *
 * @param durationSeconds Spielzeit in Sekunden
 * @returns `gold` bis 15 Minuten, `silber` bis 30 Minuten, sonst `bronze`
 */
export function medalForDuration(durationSeconds: number): Medal {
  if (durationSeconds <= 15 * 60) return 'gold'
  if (durationSeconds <= 30 * 60) return 'silber'
  return 'bronze'
}

/**
 * Prüft das Format eines Benutzernamens: 8 bis 12 Zeichen, nur Buchstaben,
 * Ziffern und Unterstrich.
 *
 * @param username Gewünschter Benutzername
 * @returns `true`, wenn das Format stimmt
 */
export function isValidUsername(username: string): boolean {
  return /^[A-Za-z0-9_]{8,12}$/.test(username)
}

/**
 * Berechnet das Alter an einem bestimmten Tag.
 *
 * @param birthDate Geburtsdatum im Format `JJJJ-MM-TT`
 * @param today Stichtag
 * @returns Alter in ganzen Jahren
 */
export function ageOn(birthDate: string, today: Date): number {
  const [year, month, day] = birthDate.split('-').map(Number)
  let age = today.getFullYear() - year
  const beforeBirthday = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  if (beforeBirthday) age -= 1
  return age
}
