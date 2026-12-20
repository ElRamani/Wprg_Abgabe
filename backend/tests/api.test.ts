import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { seedDemoData } from '../src/seed'
import { basic, freshApp, GAME_PASSWORD, registerUser, registration } from './helpers'

describe('Allgemein', () => {
  it('GET /api/health antwortet', async () => {
    const { app } = freshApp()
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
    expect(response.headers['x-content-type-options']).toBe('nosniff')
  })

  it('unbekannte Routen und kaputtes JSON geben saubere Fehler', async () => {
    const { app } = freshApp()
    expect((await request(app).get('/api/gibtsnicht')).status).toBe(404)
    const broken = await request(app).post('/api/users').set('Content-Type', 'application/json').send('{kaputt')
    expect(broken.status).toBe(400)
    expect(broken.body.error.status).toBe(400)
  })
})

describe('Prüfungen für die Rätsel', () => {
  it('GET /api/usernames/:name', async () => {
    const { app } = freshApp()
    expect((await request(app).get('/api/usernames/kurz')).body.available).toBe(false)
    expect((await request(app).get('/api/usernames/lang_genug_1')).body.available).toBe(true)
    await registerUser(app, 'lang_genug_1')
    expect((await request(app).get('/api/usernames/LANG_genug_1')).body.available).toBe(false)
  })

  it('POST /api/password-validations', async () => {
    const { app } = freshApp()
    const weak = await request(app).post('/api/password-validations').send({ password: 'abc' })
    expect(weak.body.valid).toBe(false)
    expect(weak.body.rules).toHaveLength(7)
    const strong = await request(app).post('/api/password-validations').send({ password: GAME_PASSWORD })
    expect(strong.body.valid).toBe(true)
    expect((await request(app).post('/api/password-validations').send({})).status).toBe(400)
  })

  it('GET /api/cities', async () => {
    const { app } = freshApp()
    const response = await request(app).get('/api/cities?search=pots&limit=3')
    expect(response.body.items[0]).toMatchObject({ name: 'Potsdam', country: 'Deutschland' })
    expect(response.body.items[0].lat).toBeCloseTo(52.4, 0)
    expect((await request(app).get('/api/cities?search=x&limit=99')).status).toBe(400)
  })
})

describe('Users', () => {
  it('registriert, liest, ändert, ändert das Passwort und löscht', async () => {
    const { app } = freshApp()
    const { response, auth } = await registerUser(app)
    expect(response.status).toBe(201)
    expect(response.headers.location).toBe('/api/users/me')
    expect(response.body).not.toHaveProperty('passwordHash')
    expect(response.body.email).toBe('anna@example.org')

    const me = await request(app).get('/api/users/me').set('Authorization', auth)
    expect(me.body).toMatchObject({ username: 'test_user_01', firstName: 'Anna-Lena', address: { city: 'Berlin' } })

    const patched = await request(app).patch('/api/users/me').set('Authorization', auth).send({ address: { city: 'Potsdam' } })
    expect(patched.body.address).toMatchObject({ city: 'Potsdam', street: 'Badstraße' })
    expect((await request(app).patch('/api/users/me').set('Authorization', auth).send({})).status).toBe(400)

    const weak = await request(app).put('/api/users/me/password').set('Authorization', auth).send({ password: 'kurz' })
    expect(weak.status).toBe(422)
    const changed = await request(app).put('/api/users/me/password').set('Authorization', auth).send({ password: 'ein normales passwort 1' })
    expect(changed.status).toBe(204)
    expect((await request(app).get('/api/users/me').set('Authorization', auth)).status).toBe(401)
    const newAuth = basic('test_user_01', 'ein normales passwort 1')
    expect((await request(app).get('/api/users/me').set('Authorization', newAuth)).status).toBe(200)

    expect((await request(app).delete('/api/users/me').set('Authorization', newAuth)).status).toBe(204)
    expect((await request(app).get('/api/users/me').set('Authorization', newAuth)).status).toBe(401)
  })

  it('prüft alle Felder der Registrierung', async () => {
    const { app } = freshApp()
    await registerUser(app)
    const post = (overrides: Record<string, unknown>) => request(app).post('/api/users').send(registration({ username: 'neuer_user_1', ...overrides }))

    expect((await registerUser(app, 'TEST_user_01')).response.status).toBe(409)
    expect((await post({ username: 'kurz' })).status).toBe(400)
    expect((await post({ username: 'viel_zu_lang_13' })).status).toBe(400)
    expect((await post({ password: 'abc' })).body.error.details.failed.length).toBeGreaterThan(0)
    expect((await post({ firstName: '<script>' })).status).toBe(400)
    expect((await post({ firstName: 'Al', lastName: 'Bo' })).status).toBe(400)
    expect((await post({ email: 'kein-mail' })).body.error.details.field).toBe('email')
    expect((await post({ phone: '0170 123' })).status).toBe(400)
    expect((await post({ birthDate: '2001-02-30' })).status).toBe(400)
    expect((await post({ birthDate: '2024-01-01' })).status).toBe(422)
    expect((await post({ address: { street: 'X<b>', houseNumber: '1', postalCode: '10115', city: 'Berlin' } })).status).toBe(400)
    expect((await post({ address: 'kaputt' })).status).toBe(400)
  })

  it('Basic Auth: 401, ohne Popup-Header bei Skript-Anfragen', async () => {
    const { app } = freshApp()
    await registerUser(app)
    const plain = await request(app).get('/api/users/me')
    expect(plain.status).toBe(401)
    expect(plain.headers['www-authenticate']).toContain('Basic')

    const scripted = await request(app).get('/api/users/me').set('Authorization', basic('test_user_01', 'falsch')).set('X-Requested-With', 'fetch')
    expect(scripted.status).toBe(401)
    expect(scripted.headers['www-authenticate']).toBeUndefined()
  })
})

describe('Runs', () => {
  it('voller CRUD-Durchlauf mit Rechteprüfung', async () => {
    const { app } = freshApp()
    const alice = await registerUser(app, 'alice_12345')
    const bob = await registerUser(app, 'bob_1234567')

    const created = await request(app).post('/api/runs').set('Authorization', alice.auth).send({ durationSeconds: 800, rageClicks: 12, hintsUsed: 2 })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ medal: 'gold', username: 'alice_12345', rank: 1, hintsUsed: 2, comment: '' })
    const id = created.body.id as number
    expect(created.headers.location).toBe(`/api/runs/${id}`)
    expect((await request(app).get(`/api/runs/${id}`)).body._links.self.href).toBe(`/api/runs/${id}`)

    expect((await request(app).patch(`/api/runs/${id}`).set('Authorization', bob.auth).send({ comment: 'gehackt' })).status).toBe(403)
    const edited = await request(app).patch(`/api/runs/${id}`).set('Authorization', alice.auth).send({ comment: 'Nie wieder.' })
    expect(edited.body.comment).toBe('Nie wieder.')

    expect((await request(app).delete(`/api/runs/${id}`).set('Authorization', alice.auth)).status).toBe(204)
    expect((await request(app).get(`/api/runs/${id}`)).status).toBe(404)
    expect((await request(app).get('/api/runs/abc')).status).toBe(404)
  })

  it('prüft Eingaben und Anmeldung', async () => {
    const { app } = freshApp()
    const { auth } = await registerUser(app)
    expect((await request(app).post('/api/runs').send({ durationSeconds: 1, rageClicks: 0, hintsUsed: 0 })).status).toBe(401)
    expect((await request(app).post('/api/runs').set('Authorization', auth).send({ durationSeconds: -1, rageClicks: 0, hintsUsed: 0 })).status).toBe(400)
    expect((await request(app).post('/api/runs').set('Authorization', auth).send({ durationSeconds: 5, rageClicks: 0 })).status).toBe(400)
  })

  it('Seiten, Filter und Sortierung', async () => {
    const { app, db } = freshApp()
    expect(seedDemoData(db)).toBe(24)
    expect(seedDemoData(db)).toBe(0)

    const first = await request(app).get('/api/runs?pageSize=5')
    expect(first.body).toMatchObject({ page: 1, pageSize: 5, total: 24, totalPages: 5 })
    expect(first.body._links.next.href).toContain('page=2')
    expect(first.body._links.prev).toBeUndefined()
    const durations = first.body.items.map((run: { durationSeconds: number }) => run.durationSeconds)
    expect(durations).toEqual([...durations].sort((a, b) => a - b))

    const last = await request(app).get('/api/runs?pageSize=5&page=5')
    expect(last.body.items).toHaveLength(4)
    expect(last.body._links.prev.href).toContain('page=4')

    const filtered = await request(app).get('/api/runs?medal=silber&minRage=10&maxHints=6&sort=rageClicks&order=desc')
    expect(filtered.body.total).toBeGreaterThan(0)
    for (const run of filtered.body.items) {
      expect(run.medal).toBe('silber')
      expect(run.rageClicks).toBeGreaterThanOrEqual(10)
      expect(run.hintsUsed).toBeLessThanOrEqual(6)
    }
    const rages = filtered.body.items.map((run: { rageClicks: number }) => run.rageClicks)
    expect(rages).toEqual([...rages].sort((a, b) => b - a))

    expect((await request(app).get('/api/runs?username=gertrud&maxDuration=86400&maxRage=1000')).body.total).toBe(3)
    expect((await request(app).get('/api/runs?medal=platin')).status).toBe(400)
    expect((await request(app).get('/api/runs?page=0')).status).toBe(400)
  })

  it('löscht Läufe zusammen mit dem Account', async () => {
    const { app } = freshApp()
    const { auth } = await registerUser(app)
    await request(app).post('/api/runs').set('Authorization', auth).send({ durationSeconds: 700, rageClicks: 3, hintsUsed: 0, comment: 'hi' })
    expect((await request(app).get('/api/runs')).body.total).toBe(1)
    await request(app).delete('/api/users/me').set('Authorization', auth)
    expect((await request(app).get('/api/runs')).body.total).toBe(0)
  })
})
