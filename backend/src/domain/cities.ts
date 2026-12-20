import rawCities from '../data/cities.json'

/** Eine Stadt mit Koordinaten (Daten: GeoNames, CC BY 4.0). */
export interface City {
  name: string
  country: string
  lat: number
  lon: number
}

interface CityRow extends City {
  alias?: string
  population: number
}

/**
 * Macht Text vergleichbar: Kleinbuchstaben, ohne Akzente, „ß“ als „ss“.
 *
 * @param text Beliebiger Text
 * @returns Normalisierter Text
 */
export function normalizeName(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
}

const CITIES = (rawCities as CityRow[]).map((city) => ({
  city: { name: city.name, country: city.country, lat: city.lat, lon: city.lon },
  keys: [normalizeName(city.name), ...(city.alias ? [normalizeName(city.alias)] : [])],
}))

/**
 * Sucht Städte für die Autovervollständigung. Treffer am Wortanfang kommen
 * zuerst; innerhalb davon sind große Städte vorne (die Liste ist nach
 * Einwohnern sortiert).
 *
 * @param query Suchtext, z. B. „Ber“
 * @param limit Höchstanzahl der Ergebnisse
 * @returns Passende Städte
 */
export function searchCities(query: string, limit: number): City[] {
  const needle = normalizeName(query)
  if (needle === '') return []

  const starts = CITIES.filter((entry) => entry.keys.some((key) => key.startsWith(needle)))
  const contains = CITIES.filter(
    (entry) => !entry.keys.some((key) => key.startsWith(needle)) && entry.keys.some((key) => key.includes(needle)),
  )
  return [...starts, ...contains].slice(0, limit).map((entry) => entry.city)
}

/**
 * Anzahl der bekannten Städte.
 *
 * @returns Länge der Städteliste
 */
export function cityCount(): number {
  return CITIES.length
}
