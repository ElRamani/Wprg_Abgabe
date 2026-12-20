import { useEffect, useState } from 'react'

type ConnectionState =
  | { status: 'checking' }
  | { status: 'connected' }
  | { status: 'error'; message: string }

function isHealthResponse(value: unknown): value is { status: 'ok' } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    value.status === 'ok'
  )
}

/** Zeigt an, ob das Backend erreichbar ist (GET /api/health). */
export default function BackendStatus() {
  const [connection, setConnection] = useState<ConnectionState>({
    status: 'checking',
  })

  useEffect(() => {
    const controller = new AbortController()

    async function checkBackend() {
      try {
        const response = await fetch('/api/health', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Backend antwortet mit HTTP ${response.status}.`)
        }

        const body: unknown = await response.json()
        if (!isHealthResponse(body)) {
          throw new Error('Das Backend hat eine unerwartete Antwort geliefert.')
        }

        setConnection({ status: 'connected' })
      } catch (error: unknown) {
        if (error instanceof Error && error.name === 'AbortError') {
          return
        }

        setConnection({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'Unbekannter Fehler.',
        })
      }
    }

    void checkBackend()
    return () => controller.abort()
  }, [])

  return (
    <p role="status" aria-live="polite">
      Backend:{' '}
      {connection.status === 'checking' && 'Verbindung wird geprüft …'}
      {connection.status === 'connected' && 'verbunden'}
      {connection.status === 'error' && `Fehler – ${connection.message}`}
    </p>
  )
}
