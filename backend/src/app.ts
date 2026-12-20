import cors from 'cors'
import express, { type Express } from 'express'
import type { Database } from './db'
import { errorHandler, notFoundHandler } from './errors'
import { checksRouter } from './routes/checks'
import healthRouter from './routes/health'
import { runsRouter } from './routes/runs'
import { usersRouter } from './routes/users'

/**
 * Baut die Express-App mit allen Routen. Die Datenbank wird übergeben,
 * damit die Tests eine leere Datenbank im Arbeitsspeicher benutzen können.
 *
 * @param db Datenbankverbindung
 * @param frontendOrigin Adresse des Frontends (für CORS)
 * @returns Fertig konfigurierte App
 */
export function createApp(db: Database, frontendOrigin = 'http://localhost:5173'): Express {
  const app = express()

  app.disable('x-powered-by')
  app.use((_request, response, next) => {
    response.set('X-Content-Type-Options', 'nosniff')
    next()
  })
  app.use(cors({ origin: frontendOrigin, exposedHeaders: ['Location'] }))
  app.use(express.json({ limit: '10kb' }))

  app.use('/api/health', healthRouter)
  app.use('/api/users', usersRouter(db))
  app.use('/api/runs', runsRouter(db))
  app.use('/api', checksRouter(db))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
