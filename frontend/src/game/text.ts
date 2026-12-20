/**
 * Entfernt spitze Klammern und Steuerzeichen aus einer Eingabe.
 *
 * React gibt Text ohnehin nie als HTML aus. Trotzdem sollen gar nicht erst
 * Tags in den Spielstand oder an die API gelangen (Schutz vor XSS).
 *
 * @param value Rohe Eingabe aus einem Textfeld
 * @returns Bereinigter Text
 */
export function cleanInput(value: string): string {
  return Array.from(value)
    .filter((char) => char !== '<' && char !== '>' && char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127)
    .join('')
}

/**
 * Formatiert Sekunden als `m:ss` bzw. `h:mm:ss`.
 *
 * @param totalSeconds Dauer in Sekunden
 * @returns Lesbare Dauer, z. B. `14:07`
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/**
 * Formatiert ein ISO-Datum mit Uhrzeit für die Anzeige.
 *
 * @param iso Zeitpunkt als ISO-Text
 * @returns z. B. „19.12.2026, 14:05“
 */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/**
 * Formatiert ein Datum `JJJJ-MM-TT` deutsch.
 *
 * @param date Datum als Text
 * @returns z. B. „23. April 2001“
 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' }).format(new Date(year, month - 1, day))
}

/** Anzeige-Namen der Medaillen. */
export const MEDAL_LABELS = { gold: 'Gold', silber: 'Silber', bronze: 'Bronze' } as const

/**
 * Schreibt einen Namen aus Nudelbuchstaben richtig: „ANNA-LENA“ wird „Anna-Lena“.
 *
 * @param letters Name in Großbuchstaben
 * @returns Name mit großen Anfangsbuchstaben
 */
export function titleCase(letters: string): string {
  return letters.toLowerCase().replace(/(^|[ -])(\p{L})/gu, (_match, separator: string, letter: string) => separator + letter.toUpperCase())
}
