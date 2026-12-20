/** Längen- und Breitengrad in Grad: `[lon, lat]`. */
export type LonLat = [number, number]

/** So weit darf der Klick vom Wohnort entfernt sein. */
export const TOLERANCE_KM = 200

const EARTH_RADIUS_KM = 6371

/**
 * Entfernung zweier Punkte auf der Erdkugel (Haversine-Formel).
 *
 * @param a Erster Punkt `[lon, lat]`
 * @param b Zweiter Punkt `[lon, lat]`
 * @returns Entfernung in Kilometern
 */
export function distanceKm(a: LonLat, b: LonLat): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b[1] - a[1])
  const dLon = toRadians(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a[1])) * Math.cos(toRadians(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Prüft, ob ein Klick nah genug am Wohnort liegt.
 *
 * @param picked Angeklickter Punkt
 * @param home Koordinaten der Stadt
 * @returns `true`, wenn der Abstand höchstens {@link TOLERANCE_KM} beträgt
 */
export function isCloseEnough(picked: LonLat, home: LonLat): boolean {
  return distanceKm(picked, home) <= TOLERANCE_KM
}

/** Erlaubte Hausnummern, z. B. „12“, „12a“, „12-14“ (wie im Backend). */
export const HOUSE_NUMBER = /^\d{1,4}\s?[A-Za-z]?(?:[-/]\d{1,4}\s?[A-Za-z]?)?$/

/** Erlaubte Postleitzahlen, auch aus dem Ausland (wie im Backend). */
export const POSTAL_CODE = /^[A-Za-z0-9 -]{3,10}$/
