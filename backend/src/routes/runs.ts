import { Router } from 'express'
import { currentUser, requireAuth } from '../auth'
import type { Database } from '../db'
import { MEDALS } from '../domain/rules'
import { HttpError } from '../errors'
import {
  createRun,
  deleteRun,
  findRunById,
  listRuns,
  RUN_SORT_FIELDS,
  updateRunComment,
  type Run,
  type RunQuery,
} from '../repositories/runRepository'
import { optionalQueryEnum, optionalQueryInteger, requireInteger, requireObject, requireText } from '../validation'

const MAX_SECONDS = 24 * 60 * 60

/**
 * Darstellung eines Laufs mit Links.
 *
 * @param run Gespeicherter Lauf
 * @returns JSON-Objekt für die Antwort
 */
export function toRunResource(run: Run) {
  return {
    ...run,
    _links: {
      self: { href: `/api/runs/${run.id}` },
      collection: { href: '/api/runs' },
      player: { href: `/api/runs?username=${encodeURIComponent(run.username)}` },
    },
  }
}

/**
 * Liest Filter, Sortierung und Seite aus den Query-Parametern.
 *
 * @param query `request.query`
 * @returns Geprüfte Abfrage
 */
export function parseRunQuery(query: Record<string, unknown>): RunQuery {
  const username = typeof query.username === 'string' && query.username.trim() !== '' ? query.username.trim() : undefined
  return {
    page: optionalQueryInteger(query.page, 'page', 1, 100_000) ?? 1,
    pageSize: optionalQueryInteger(query.pageSize, 'pageSize', 1, 50) ?? 10,
    username: username?.slice(0, 40),
    medal: optionalQueryEnum(query.medal, 'medal', MEDALS),
    maxDuration: optionalQueryInteger(query.maxDuration, 'maxDuration', 0, MAX_SECONDS),
    minRage: optionalQueryInteger(query.minRage, 'minRage', 0, 1_000_000),
    maxRage: optionalQueryInteger(query.maxRage, 'maxRage', 0, 1_000_000),
    maxHints: optionalQueryInteger(query.maxHints, 'maxHints', 0, 1_000),
    sort: optionalQueryEnum(query.sort, 'sort', RUN_SORT_FIELDS) ?? 'durationSeconds',
    order: optionalQueryEnum(query.order, 'order', ['asc', 'desc'] as const) ?? 'asc',
  }
}

function pageLink(query: Record<string, unknown>, page: number): { href: string } {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string' && value !== '' && key !== 'page') params.set(key, value)
  }
  params.set('page', String(page))
  return { href: `/api/runs?${params.toString()}` }
}

function parseId(value: string | string[] | undefined): number {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : Number.NaN
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(404, 'Diesen Lauf gibt es nicht.')
  }
  return id
}

/**
 * Router für `/api/runs`: die Hall of Fame.
 *
 * - `GET    /api/runs`     – Liste mit Seiten, Filtern und Sortierung
 * - `POST   /api/runs`     – eigenen Lauf speichern (Basic Auth)
 * - `GET    /api/runs/:id` – einzelner Lauf
 * - `PATCH  /api/runs/:id` – Kommentar eines eigenen Laufs ändern (Basic Auth)
 * - `DELETE /api/runs/:id` – eigenen Lauf löschen (Basic Auth)
 *
 * @param db Datenbankverbindung
 * @returns Express-Router
 */
export function runsRouter(db: Database): Router {
  const router = Router()
  const auth = requireAuth(db)

  function ownRun(idParam: string | string[] | undefined, userId: number): Run {
    const run = findRunById(db, parseId(idParam))
    if (!run) throw new HttpError(404, 'Diesen Lauf gibt es nicht.')
    if (run.userId !== userId) throw new HttpError(403, 'Das ist nicht dein Lauf.')
    return run
  }

  router.get('/', (request, response) => {
    const rawQuery = request.query as Record<string, unknown>
    const query = parseRunQuery(rawQuery)
    const { items, total } = listRuns(db, query)
    const totalPages = Math.max(1, Math.ceil(total / query.pageSize))

    response.json({
      items: items.map(toRunResource),
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages,
      _links: {
        self: pageLink(rawQuery, query.page),
        first: pageLink(rawQuery, 1),
        last: pageLink(rawQuery, totalPages),
        ...(query.page > 1 ? { prev: pageLink(rawQuery, Math.min(query.page - 1, totalPages)) } : {}),
        ...(query.page < totalPages ? { next: pageLink(rawQuery, query.page + 1) } : {}),
      },
    })
  })

  router.post('/', auth, (request, response) => {
    const body = requireObject(request.body)
    const run = createRun(db, {
      userId: currentUser(response).id,
      durationSeconds: requireInteger(body, 'durationSeconds', 1, MAX_SECONDS),
      rageClicks: requireInteger(body, 'rageClicks', 0, 1_000_000),
      hintsUsed: requireInteger(body, 'hintsUsed', 0, 1_000),
      comment: 'comment' in body ? requireText(body, 'comment', 0, 140) : '',
    })
    response.status(201).location(`/api/runs/${run.id}`).json(toRunResource(run))
  })

  router.get('/:id', (request, response) => {
    const run = findRunById(db, parseId(request.params.id))
    if (!run) throw new HttpError(404, 'Diesen Lauf gibt es nicht.')
    response.json(toRunResource(run))
  })

  router.patch('/:id', auth, (request, response) => {
    const run = ownRun(request.params.id, currentUser(response).id)
    const comment = requireText(requireObject(request.body), 'comment', 0, 140)
    response.json(toRunResource(updateRunComment(db, run.id, comment)))
  })

  router.delete('/:id', auth, (request, response) => {
    const run = ownRun(request.params.id, currentUser(response).id)
    deleteRun(db, run.id)
    response.status(204).end()
  })

  return router
}
