/** Ein Monat eines Jahres (Monat 1–12). */
export interface YearMonth {
  year: number
  month: number
}

/** Abstände, die der Schieberegler anbietet (in Monaten). */
export const STEP_OPTIONS = [1, 2, 3, 6, 12, 24, 60, 120]

/** Jüngstes und höchstes erlaubtes Alter. */
export const MIN_AGE = 5
export const MAX_AGE = 100

/**
 * Verschiebt einen Monat um eine Anzahl Monate.
 *
 * @param value Ausgangsmonat
 * @param delta Positive Zahl = später, negative = früher
 * @returns Der neue Monat
 */
export function addMonths(value: YearMonth, delta: number): YearMonth {
  const total = value.year * 12 + (value.month - 1) + delta
  return { year: Math.floor(total / 12), month: (total % 12) + 1 }
}

/**
 * Anzahl der Monate von `from` bis `to`.
 *
 * @param from Früherer Monat
 * @param to Späterer Monat
 * @returns Differenz in Monaten
 */
export function monthsBetween(from: YearMonth, to: YearMonth): number {
  return to.year * 12 + to.month - (from.year * 12 + from.month)
}

/**
 * Beschreibt einen Abstand in Worten.
 *
 * @param months Abstand in Monaten
 * @returns z. B. „1 Monat“, „6 Monate“, „2 Jahre“, „1 Jahr und 3 Monate“
 */
export function describeStep(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  const yearText = years === 1 ? '1 Jahr' : `${years} Jahre`
  const monthText = rest === 1 ? '1 Monat' : `${rest} Monate`
  if (years === 0) return monthText
  if (rest === 0) return yearText
  return `${yearText} und ${monthText}`
}

/**
 * Anzahl der Tage eines Monats.
 *
 * @param value Monat
 * @returns 28 bis 31
 */
export function daysInMonth(value: YearMonth): number {
  return new Date(value.year, value.month, 0).getDate()
}

/**
 * Wochentag des Monatsersten, Montag = 0.
 *
 * @param value Monat
 * @returns 0 (Montag) bis 6 (Sonntag)
 */
export function firstWeekday(value: YearMonth): number {
  return (new Date(value.year, value.month - 1, 1).getDay() + 6) % 7
}

/**
 * Name des Monats auf Deutsch.
 *
 * @param month 1–12
 * @returns z. B. „Dezember“
 */
export function monthName(month: number): string {
  return new Intl.DateTimeFormat('de-DE', { month: 'long' }).format(new Date(2000, month - 1, 1))
}

/**
 * Alter an einem Stichtag.
 *
 * @param birth Geburtsmonat
 * @param day Geburtstag im Monat
 * @param today Stichtag
 * @returns Alter in ganzen Jahren
 */
export function ageOn(birth: YearMonth, day: number, today: Date): number {
  let age = today.getFullYear() - birth.year
  const month = today.getMonth() + 1
  if (month < birth.month || (month === birth.month && today.getDate() < day)) age -= 1
  return age
}

/**
 * Prüft, ob in einem Monat überhaupt ein Geburtstag mit erlaubtem Alter liegt.
 *
 * @param value Gewählter Monat
 * @param today Stichtag
 * @returns `true`, wenn mindestens ein Tag ein Alter von 5 bis 100 ergibt
 */
export function isMonthPlausible(value: YearMonth, today: Date): boolean {
  const oldest = ageOn(value, 1, today)
  const youngest = ageOn(value, daysInMonth(value), today)
  return oldest >= MIN_AGE && youngest <= MAX_AGE
}

/**
 * Der Spruch zum Alter.
 *
 * @param age Alter in Jahren
 * @returns Kommentar
 */
export function ageComment(age: number): string {
  if (age < 16) return 'Haben dir deine Mama und Papa erlaubt, am Handy zu spielen?'
  if (age <= 17) return 'Alt genug für die Schule, aber nicht für die Sachen, die Spaß machen.'
  if (age <= 25) return 'Perfektes Alter, sage ich.'
  if (age <= 30) return 'Pack die Fritten in die Tüte, Broski 🥀💔'
  return 'Holy Unc.'
}

/**
 * Formatiert ein Datum als `JJJJ-MM-TT`.
 *
 * @param value Monat
 * @param day Tag
 * @returns Datum als Text
 */
export function toIsoDate(value: YearMonth, day: number): string {
  return `${value.year}-${String(value.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
