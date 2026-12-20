import type { ErrorRequestHandler, RequestHandler } from 'express'

/**
 * Fehler mit HTTP-Statuscode. Wird in Routen geworfen und von
 * {@link errorHandler} in eine einheitliche JSON-Antwort übersetzt.
 */
export class HttpError extends Error {
  /**
   * @param status HTTP-Statuscode, z. B. 400 oder 404
   * @param message Für Menschen lesbare Fehlermeldung
   * @param details Optionale Zusatzinfos, z. B. fehlerhafte Felder
   */
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

/**
 * Antwortet auf alle unbekannten Routen mit 404 im einheitlichen Fehlerformat.
 */
export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(new HttpError(404, `Route ${request.method} ${request.path} existiert nicht.`))
}

/**
 * Zentrale Fehlerbehandlung. Erzeugt immer
 * `{ "error": { "status", "message", "details"? } }`.
 */
export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error)
    return
  }

  if (error instanceof HttpError) {
    response.status(error.status).json({
      error: { status: error.status, message: error.message, details: error.details },
    })
    return
  }

  // Ungültiges JSON im Request-Body (von express.json() geworfen)
  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    response.status(400).json({ error: { status: 400, message: 'Ungültiges JSON im Request-Body.' } })
    return
  }

  console.error(error)
  response.status(500).json({ error: { status: 500, message: 'Interner Serverfehler.' } })
}
