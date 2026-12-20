/** Ziffern auf der Wählscheibe, im Uhrzeigersinn rückwärts ab dem Anschlag. */
export const DIAL_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

/** Position des Metallhakens (Grad im Uhrzeigersinn ab 12 Uhr). */
export const FINGER_STOP = 125

const FIRST_HOLE = 62
const SPACING = 30

/**
 * Winkel eines Fingerlochs in Ruhestellung (Grad im Uhrzeigersinn ab 12 Uhr).
 *
 * @param index Position in {@link DIAL_DIGITS}
 * @returns Winkel von 0 bis 359
 */
export function holeAngle(index: number): number {
  return (((FIRST_HOLE - index * SPACING) % 360) + 360) % 360
}

/**
 * Wie weit die Scheibe für eine Ziffer gedreht werden muss: bei der 1 am
 * wenigsten, bei der 0 am meisten – wie beim echten Telefon.
 *
 * @param index Position in {@link DIAL_DIGITS}
 * @returns Drehweg in Grad
 */
export function travelFor(index: number): number {
  return (((FINGER_STOP - holeAngle(index)) % 360) + 360) % 360
}

/**
 * Winkel eines Punkts um den Mittelpunkt (Grad im Uhrzeigersinn ab 12 Uhr).
 *
 * @param dx Abstand nach rechts
 * @param dy Abstand nach unten
 * @returns Winkel von 0 bis 359
 */
export function angleOf(dx: number, dy: number): number {
  const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI
  return (degrees + 360) % 360
}

/**
 * Kleinste Differenz zwischen zwei Winkeln (positiv = im Uhrzeigersinn).
 *
 * @param from Startwinkel
 * @param to Zielwinkel
 * @returns Differenz von −180 bis 180
 */
export function angleDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180
}

/**
 * Prüft die Länge einer Telefonnummer (ohne Vorwahl).
 *
 * @param digits Gewählte Ziffern
 * @returns `true` bei 6 bis 13 Ziffern
 */
export function isPhoneLengthOk(digits: string): boolean {
  return /^\d{6,13}$/.test(digits)
}
