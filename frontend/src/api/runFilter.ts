import type { RunFilter } from './endpoints'

function numberParam(params: URLSearchParams, name: string): number | undefined {
  const value = params.get(name)
  return value && /^\d+$/.test(value) ? Number(value) : undefined
}

/**
 * Liest den Filter aus der Adresszeile. So lässt sich eine gefilterte Liste
 * verlinken und „Zurück“ im Browser funktioniert.
 *
 * @param params Query-Parameter der aktuellen Adresse
 * @returns Filter für die Bestenliste
 */
export function filterFromParams(params: URLSearchParams): RunFilter {
  const medal = params.get('medal')
  const sort = params.get('sort')
  return {
    page: numberParam(params, 'page') ?? 1,
    username: params.get('username') ?? undefined,
    medal: medal === 'gold' || medal === 'silber' || medal === 'bronze' ? medal : undefined,
    maxDuration: numberParam(params, 'maxDuration'),
    minRage: numberParam(params, 'minRage'),
    maxHints: numberParam(params, 'maxHints'),
    sort: sort === 'rageClicks' || sort === 'hintsUsed' || sort === 'createdAt' ? sort : 'durationSeconds',
    order: params.get('order') === 'desc' ? 'desc' : 'asc',
  }
}
