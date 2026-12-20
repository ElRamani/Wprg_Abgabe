import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, isAbortError } from './client'

/** Zustand einer Abfrage von {@link useApiData}. */
export interface ApiData<T> {
  data: T | undefined
  error: string | undefined
  loading: boolean
  reload: () => void
}

/**
 * Lädt Daten von der API, sobald sich `key` ändert, und bricht veraltete
 * Anfragen ab. Ist `key` `null`, wird nichts geladen.
 *
 * @param key Eindeutiger Schlüssel der Abfrage, z. B. die URL
 * @param load Funktion, die die Daten lädt
 * @returns Daten, Fehler, Ladezustand und eine Funktion zum Neuladen
 */
export function useApiData<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>): ApiData<T> {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ key: string | null; data?: T; error?: string }>({ key: null })
  const loadRef = useRef(load)

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    if (key === null) {
      return
    }

    const requestKey = `${key}#${version}`
    const controller = new AbortController()
    loadRef.current(controller.signal).then(
      (data) => setResult({ key: requestKey, data }),
      (error: unknown) => {
        if (!isAbortError(error)) {
          setResult((previous) => ({ key: requestKey, data: previous.data, error: errorMessage(error) }))
        }
      },
    )
    return () => controller.abort()
  }, [key, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])
  const current = result.key === `${key}#${version}`

  return {
    data: result.data,
    error: current ? result.error : undefined,
    loading: key !== null && !current,
    reload,
  }
}
