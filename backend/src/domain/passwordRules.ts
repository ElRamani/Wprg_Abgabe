/** Eine Passwortregel aus dem Passwort-Rätsel. */
export interface PasswordRule {
  id: string
  description: string
  check: (password: string) => boolean
}

/** Ergebnis einer Regel für ein bestimmtes Passwort. */
export interface PasswordRuleResult {
  id: string
  description: string
  passed: boolean
}

/**
 * Zerlegt einen Text in einzelne Zeichen (ein Emoji zählt als ein Zeichen).
 *
 * @param text Beliebiger Text
 * @returns Liste der Zeichen
 */
export function characters(text: string): string[] {
  return Array.from(text)
}

/**
 * Prüft, ob eine Zahl eine Primzahl ist.
 *
 * @param value Ganze Zahl
 * @returns `true` für 2, 3, 5, 7, 11, …
 */
export function isPrime(value: number): boolean {
  if (value < 2) return false
  for (let divisor = 2; divisor * divisor <= value; divisor += 1) {
    if (value % divisor === 0) return false
  }
  return true
}

/**
 * Zählt alle Ziffern eines Textes zusammen.
 *
 * @param text Beliebiger Text
 * @returns Summe der Ziffern, z. B. 15 für "a7b8"
 */
export function digitSum(text: string): number {
  return characters(text)
    .filter((char) => /\d/.test(char))
    .reduce((sum, digit) => sum + Number(digit), 0)
}

/** Die Regeln in der Reihenfolge, in der sie im Spiel auftauchen. */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: 'letters-and-digits',
    description: 'Mindestens 8 Zeichen, mit Buchstaben und Zahlen.',
    check: (password) => characters(password).length >= 8 && /\p{L}/u.test(password) && /\d/.test(password),
  },
  {
    id: 'special-character',
    description: 'Mindestens ein Sonderzeichen, zum Beispiel ! ? # oder %.',
    check: (password) => /[^\p{L}\p{N}\s]/u.test(password),
  },
  {
    id: 'max-length',
    description: 'Höchstens 16 Zeichen. Wer soll sich das sonst merken?',
    check: (password) => characters(password).length <= 16,
  },
  {
    id: 'prime-length',
    description:
      'Die Anzahl der Zeichen muss eine Primzahl sein. Eine Primzahl ist nur durch 1 und durch sich selbst teilbar, zum Beispiel 2, 3, 5, 7, 11 oder 13.',
    check: (password) => isPrime(characters(password).length),
  },
  {
    id: 'no-vowels',
    description: 'Keine Vokale. A, E, I, O, U, Ä, Ö und Ü sind ausverkauft.',
    check: (password) => !/[aeiouäöü]/iu.test(password),
  },
  {
    id: 'no-duplicates',
    description: 'Kein Zeichen darf doppelt vorkommen.',
    check: (password) => new Set(characters(password)).size === characters(password).length,
  },
  {
    id: 'digit-sum',
    description: 'Alle Ziffern zusammengezählt müssen genau 15 ergeben.',
    check: (password) => digitSum(password) === 15,
  },
]

/**
 * Prüft ein Passwort gegen alle Regeln.
 *
 * @param password Zu prüfendes Passwort
 * @returns Ergebnis pro Regel, in Spielreihenfolge
 */
export function checkPassword(password: string): PasswordRuleResult[] {
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, description: rule.description, passed: rule.check(password) }))
}

/**
 * Gibt an, ob ein Passwort alle Regeln des Rätsels erfüllt.
 *
 * @param password Zu prüfendes Passwort
 * @returns `true`, wenn jede Regel erfüllt ist
 */
export function isGamePasswordValid(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.check(password))
}

/**
 * Regeln für ein „normales“ Passwort, das man nach dem Spiel setzen kann.
 * Die Rätsel-Regeln sind öffentlich – ein Passwort, das sie erfüllt, ist
 * deshalb leicht zu erraten.
 *
 * @param password Neues Passwort
 * @returns Fehlermeldung oder `null`, wenn das Passwort in Ordnung ist
 */
export function normalPasswordProblem(password: string): string | null {
  const length = characters(password).length
  if (length < 10) return 'Das Passwort muss mindestens 10 Zeichen lang sein.'
  if (length > 72) return 'Das Passwort darf höchstens 72 Zeichen lang sein.'
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Das Passwort braucht Buchstaben und Zahlen.'
  if (isGamePasswordValid(password)) return 'Dieses Passwort erfüllt die Rätsel-Regeln und ist deshalb leicht zu erraten.'
  return null
}
