import { useEffect, useState } from 'react'

/** Tiden just nu, uppdaterad med jämna mellanrum så att "för X min sedan" håller sig aktuell. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
