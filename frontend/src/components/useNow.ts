import { useEffect, useState } from 'react'

/**
 * Aktuelle Uhrzeit, die sich regelmäßig aktualisiert (für Stoppuhren).
 *
 * @param intervalMs Abstand der Aktualisierungen in Millisekunden
 * @returns Aktueller Zeitpunkt in Millisekunden
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])

  return now
}
