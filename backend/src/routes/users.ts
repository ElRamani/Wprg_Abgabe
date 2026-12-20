import { Router } from 'express'
import { currentUser, hashPassword, requireAuth } from '../auth'
import type { Database } from '../db'
import { checkPassword, isGamePasswordValid, normalPasswordProblem } from '../domain/passwordRules'
import { ageOn, isValidUsername } from '../domain/rules'
import { HttpError } from '../errors'
import {
  createUser,
  deleteUser,
  findUserByUsername,
  updatePasswordHash,
  updateUser,
  type Address,
  type User,
  type UserChanges,
} from '../repositories/userRepository'
import {
  requireDate,
  requireEmail,
  requireMatch,
  requireObject,
  requireText,
  type UnknownBody,
} from '../validation'

const NAME = /^\p{L}+(?:[ -]\p{L}+)*$/u
const PHONE = /^\+\d{1,3} \d{6,13}$/
const HOUSE_NUMBER = /^\d{1,4}\s?[A-Za-z]?(?:[-/]\d{1,4}\s?[A-Za-z]?)?$/
const POSTAL_CODE = /^[A-Za-z0-9 -]{3,10}$/

/**
 * Öffentliche Darstellung eines Nutzers: ohne Passwort-Hash, mit Links.
 *
 * @param user Gespeicherter Nutzer
 * @returns JSON-Objekt für die Antwort
 */
export function toUserResource(user: User) {
  return {
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    birthDate: user.birthDate,
    address: user.address,
    createdAt: user.createdAt,
    _links: {
      self: { href: '/api/users/me' },
      password: { href: '/api/users/me/password' },
      runs: { href: `/api/runs?username=${encodeURIComponent(user.username)}` },
    },
  }
}

function readName(body: UnknownBody, field: string): string {
  return requireMatch(body, field, NAME, `Feld "${field}" darf nur Buchstaben, Leerzeichen und Bindestriche enthalten.`)
}

function readAddress(value: unknown): Address {
  const address = requireObject(value, 'Feld "address"')
  return {
    street: requireText(address, 'street', 2, 80),
    houseNumber: requireMatch(address, 'houseNumber', HOUSE_NUMBER, 'Die Hausnummer sieht ungewöhnlich aus.'),
    postalCode: requireMatch(address, 'postalCode', POSTAL_CODE, 'Die Postleitzahl sieht ungewöhnlich aus.'),
    city: requireText(address, 'city', 2, 80),
  }
}

function readChanges(body: UnknownBody): UserChanges {
  const changes: UserChanges = {}
  if ('firstName' in body) changes.firstName = readName(body, 'firstName')
  if ('lastName' in body) changes.lastName = readName(body, 'lastName')
  if ('email' in body) changes.email = requireEmail(body, 'email')
  if ('phone' in body) changes.phone = requireMatch(body, 'phone', PHONE, 'Die Telefonnummer muss wie „+49 1701234567“ aussehen.')
  if ('address' in body) {
    const address = requireObject(body.address, 'Feld "address"')
    const partial: Partial<Address> = {}
    if ('street' in address) partial.street = requireText(address, 'street', 2, 80)
    if ('houseNumber' in address) partial.houseNumber = requireMatch(address, 'houseNumber', HOUSE_NUMBER, 'Die Hausnummer sieht ungewöhnlich aus.')
    if ('postalCode' in address) partial.postalCode = requireMatch(address, 'postalCode', POSTAL_CODE, 'Die Postleitzahl sieht ungewöhnlich aus.')
    if ('city' in address) partial.city = requireText(address, 'city', 2, 80)
    changes.address = partial
  }
  return changes
}

/**
 * Router für `/api/users`: Registrierung und das eigene Profil.
 *
 * - `POST   /api/users`             – Registrierung (öffentlich)
 * - `GET    /api/users/me`          – eigenes Profil (Basic Auth)
 * - `PATCH  /api/users/me`          – Profil ändern (Basic Auth)
 * - `PUT    /api/users/me/password` – Passwort ersetzen (Basic Auth)
 * - `DELETE /api/users/me`          – Account löschen (Basic Auth)
 *
 * @param db Datenbankverbindung
 * @returns Express-Router
 */
export function usersRouter(db: Database): Router {
  const router = Router()
  const auth = requireAuth(db)

  router.post('/', (request, response) => {
    const body = requireObject(request.body)
    const username = requireText(body, 'username', 1, 40)
    if (!isValidUsername(username)) {
      throw new HttpError(400, 'Der Benutzername muss 8 bis 12 Zeichen lang sein: Buchstaben, Ziffern und _.', { field: 'username' })
    }
    if (findUserByUsername(db, username)) {
      throw new HttpError(409, 'Diesen Benutzernamen gibt es schon.', { field: 'username' })
    }

    const password = typeof body.password === 'string' ? body.password : ''
    if (!isGamePasswordValid(password)) {
      const failed = checkPassword(password).filter((rule) => !rule.passed)
      throw new HttpError(422, 'Das Passwort erfüllt nicht alle Regeln.', { field: 'password', failed })
    }

    const firstName = readName(body, 'firstName')
    const lastName = readName(body, 'lastName')
    for (const [field, name] of [['firstName', firstName], ['lastName', lastName]] as const) {
      if (name.replace(/[ -]/g, '').length < 3) {
        throw new HttpError(400, 'Vor- und Nachname brauchen jeweils mindestens 3 Buchstaben.', { field })
      }
    }

    const birthDate = requireDate(body, 'birthDate')
    const age = ageOn(birthDate, new Date())
    if (age < 5 || age > 100) {
      throw new HttpError(422, 'Das Alter muss zwischen 5 und 100 Jahren liegen.', { field: 'birthDate' })
    }

    const user = createUser(db, {
      username,
      passwordHash: hashPassword(password),
      firstName,
      lastName,
      email: requireEmail(body, 'email'),
      phone: requireMatch(body, 'phone', PHONE, 'Die Telefonnummer muss wie „+49 1701234567“ aussehen.'),
      birthDate,
      address: readAddress(body.address),
    })

    response.status(201).location('/api/users/me').json(toUserResource(user))
  })

  router.get('/me', auth, (_request, response) => {
    response.json(toUserResource(currentUser(response)))
  })

  router.patch('/me', auth, (request, response) => {
    const changes = readChanges(requireObject(request.body))
    if (Object.keys(changes).length === 0) {
      throw new HttpError(400, 'Keine änderbaren Felder angegeben.')
    }
    response.json(toUserResource(updateUser(db, currentUser(response), changes)))
  })

  router.put('/me/password', auth, (request, response) => {
    const body = requireObject(request.body)
    const password = typeof body.password === 'string' ? body.password : ''
    const problem = normalPasswordProblem(password)
    if (problem) {
      throw new HttpError(422, problem, { field: 'password' })
    }
    updatePasswordHash(db, currentUser(response).id, hashPassword(password))
    response.status(204).end()
  })

  router.delete('/me', auth, (_request, response) => {
    deleteUser(db, currentUser(response).id)
    response.status(204).end()
  })

  return router
}
