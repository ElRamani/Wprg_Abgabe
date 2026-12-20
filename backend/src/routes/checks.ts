import { Router } from 'express'
import type { Database } from '../db'
import { searchCities } from '../domain/cities'
import { checkPassword } from '../domain/passwordRules'
import { isValidUsername } from '../domain/rules'
import { HttpError } from '../errors'
import { findUserByUsername } from '../repositories/userRepository'
import { optionalQueryInteger, requireObject } from '../validation'

/**
 * Router für die Prüfungen, die die Rätsel brauchen.
 *
 * - `GET  /api/usernames/:username`  – ist der Name gültig und noch frei?
 * - `POST /api/password-validations` – welche Passwortregeln sind erfüllt?
 * - `GET  /api/cities?search=`       – Städte mit Koordinaten für den Globus
 *
 * Das Passwort steht im Body und nicht in der URL, damit es nicht in
 * Server-Logs oder im Browserverlauf landet. Gespeichert wird es hier nicht.
 *
 * @param db Datenbankverbindung
 * @returns Express-Router
 */
export function checksRouter(db: Database): Router {
  const router = Router()

  router.get('/usernames/:username', (request, response) => {
    const username = request.params.username
    if (!isValidUsername(username)) {
      response.json({ username, available: false, reason: '8 bis 12 Zeichen: nur Buchstaben, Ziffern und _.' })
      return
    }
    const taken = findUserByUsername(db, username) !== undefined
    response.json({ username, available: !taken, reason: taken ? 'Diesen Namen gibt es schon.' : 'Der Name ist frei.' })
  })

  router.post('/password-validations', (request, response) => {
    const body = requireObject(request.body)
    if (typeof body.password !== 'string' || body.password.length > 200) {
      throw new HttpError(400, 'Feld "password" fehlt oder ist viel zu lang.', { field: 'password' })
    }
    const rules = checkPassword(body.password)
    response.json({ valid: rules.every((rule) => rule.passed), rules })
  })

  router.get('/cities', (request, response) => {
    const search = typeof request.query.search === 'string' ? request.query.search.slice(0, 60) : ''
    const limit = optionalQueryInteger(request.query.limit, 'limit', 1, 20) ?? 8
    response.json({ items: searchCities(search, limit) })
  })

  return router
}
