import { HttpError } from './errors'

/** Ein Request-Body, wie er von `express.json()` kommt – noch ungeprüft. */
export type UnknownBody = Record<string, unknown>

const HTML_OR_CONTROL = /[<>\u0000-\u001f\u007f]/

/**
 * Stellt sicher, dass der Body ein JSON-Objekt ist.
 *
 * @param body `request.body` oder ein verschachteltes Feld
 * @param name Name für die Fehlermeldung
 * @returns Den Body als Objekt
 */
export function requireObject(body: unknown, name = 'Request-Body'): UnknownBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, `${name} muss ein JSON-Objekt sein.`)
  }
  return body as UnknownBody
}

/**
 * Liest ein Textfeld, kürzt Leerzeichen und prüft die Länge.
 * Spitze Klammern und Steuerzeichen werden abgelehnt, damit kein HTML oder
 * Skript in der Datenbank landet (Schutz vor XSS).
 *
 * @param body Request-Body
 * @param field Feldname
 * @param min Mindestlänge
 * @param max Höchstlänge
 * @returns Der bereinigte Text
 */
export function requireText(body: UnknownBody, field: string, min: number, max: number): string {
  const value = body[field]
  if (typeof value !== 'string') {
    throw new HttpError(400, `Feld "${field}" fehlt oder ist kein Text.`, { field })
  }
  if (HTML_OR_CONTROL.test(value)) {
    throw new HttpError(400, `Feld "${field}" darf keine spitzen Klammern oder Steuerzeichen enthalten.`, { field })
  }

  const text = value.trim().replace(/\s+/g, ' ')
  if (text.length < min || text.length > max) {
    throw new HttpError(400, `Feld "${field}" muss ${min} bis ${max} Zeichen lang sein.`, { field })
  }
  return text
}

/**
 * Wie {@link requireText}, prüft aber zusätzlich ein Muster.
 *
 * @param body Request-Body
 * @param field Feldname
 * @param pattern Regulärer Ausdruck für den ganzen Wert
 * @param message Fehlermeldung, falls das Muster nicht passt
 * @returns Der bereinigte Text
 */
export function requireMatch(body: UnknownBody, field: string, pattern: RegExp, message: string): string {
  const text = requireText(body, field, 1, 254)
  if (!pattern.test(text)) {
    throw new HttpError(400, message, { field })
  }
  return text
}

/**
 * Prüft eine E-Mail-Adresse grob auf das Format `name@domain.tld`.
 *
 * @param body Request-Body
 * @param field Feldname
 * @returns Die E-Mail-Adresse in Kleinbuchstaben
 */
export function requireEmail(body: UnknownBody, field: string): string {
  return requireMatch(body, field, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Das ist keine gültige E-Mail-Adresse.').toLowerCase()
}

/**
 * Liest ein Datum im Format `JJJJ-MM-TT` und prüft, ob es den Tag gibt.
 *
 * @param body Request-Body
 * @param field Feldname
 * @returns Das Datum als Text
 */
export function requireDate(body: UnknownBody, field: string): string {
  const text = requireMatch(body, field, /^\d{4}-\d{2}-\d{2}$/, `Feld "${field}" muss ein Datum wie 2001-04-23 sein.`)
  const date = new Date(`${text}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    throw new HttpError(400, `Den ${text} gibt es nicht.`, { field })
  }
  return text
}

/**
 * Liest eine ganze Zahl und prüft den Wertebereich.
 *
 * @param body Request-Body
 * @param field Feldname
 * @param min Kleinster erlaubter Wert
 * @param max Größter erlaubter Wert
 * @returns Die Zahl
 */
export function requireInteger(body: UnknownBody, field: string, min: number, max: number): number {
  const value = body[field]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new HttpError(400, `Feld "${field}" muss eine ganze Zahl von ${min} bis ${max} sein.`, { field })
  }
  return value
}

/**
 * Liest einen optionalen ganzzahligen Query-Parameter.
 *
 * @param value Wert aus `request.query`
 * @param name Name des Parameters
 * @param min Kleinster erlaubter Wert
 * @param max Größter erlaubter Wert
 * @returns Die Zahl oder `undefined`, wenn der Parameter fehlt
 */
export function optionalQueryInteger(value: unknown, name: string, min: number, max: number): number | undefined {
  if (value === undefined || value === '') {
    return undefined
  }

  const number = typeof value === 'string' && /^-?\d+$/.test(value) ? Number(value) : Number.NaN
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new HttpError(400, `Query-Parameter "${name}" muss eine ganze Zahl von ${min} bis ${max} sein.`, { field: name })
  }
  return number
}

/**
 * Liest einen optionalen Query-Parameter, der nur bestimmte Werte haben darf.
 *
 * @param value Wert aus `request.query`
 * @param name Name des Parameters
 * @param allowed Erlaubte Werte
 * @returns Der Wert oder `undefined`, wenn der Parameter fehlt
 */
export function optionalQueryEnum<T extends string>(value: unknown, name: string, allowed: readonly T[]): T | undefined {
  if (value === undefined || value === '') {
    return undefined
  }

  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new HttpError(400, `Query-Parameter "${name}" muss einer von ${allowed.join(', ')} sein.`, { field: name })
  }
  return value as T
}
